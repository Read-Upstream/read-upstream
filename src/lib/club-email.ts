import "server-only";
import { createHmac, randomUUID, timingSafeEqual } from "crypto";
import { loadLocal, mutate, serviceClient } from "./db";
import type { ChapterWithMeetings as Chapter } from "./types";
import { membersOf, roleIn, type Person } from "./members";
import { detailsFor } from "./meetings";
import { todayISO } from "./dates";
import { emailOn, sendBatch, simpleHtml, textToHtml } from "./email";
import { SITE } from "./site";

/**
 * Club emails: an organizer (or the host of the next meeting) writes once, and each
 * member gets their own copy. It comes from Read Upstream with the sender's name on
 * it, and Reply-To is the sender's own address, so replies land in their inbox.
 */

export const DAILY_CAP = 2;
export const SUBJECT_MAX = 150;
export const BODY_MAX = 5000;

type Contact = { id: string; email: string; name: string; club_emails: boolean };

async function contacts(ids: string[]): Promise<Contact[]> {
  if (!ids.length) return [];
  const db = serviceClient();
  if (db) {
    const { data, error } = await db.from("people").select("id, email, name, club_emails").in("id", ids);
    if (error) throw new Error(error.message);
    return (data ?? []).map((p) => ({ ...p, club_emails: p.club_emails !== false }));
  }
  return ((await loadLocal()).people ?? [])
    .filter((p) => ids.includes(p.id))
    .map((p) => ({ id: p.id, email: p.email, name: p.name, club_emails: p.club_emails !== false }));
}

/** Can this person email the club? Organizers always; a member only while hosting the next meeting. */
export async function canEmailClub(c: Chapter, me: Person): Promise<boolean> {
  const role = await roleIn(c.id, me.id);
  if (role === "organizer") return true;
  if (!role) return false;
  const next = c.meetings.filter((m) => m.date >= todayISO() && !m.imported).sort((a, b) => a.date.localeCompare(b.date))[0];
  if (!next) return false;
  return (await detailsFor([next.id]))[next.id]?.host_id === me.id;
}

/** Who would get it: members other than the sender who haven't turned club emails off. */
export async function recipientsFor(chapterId: string, senderId: string) {
  const members = await membersOf(chapterId);
  const people = await contacts(members.map((m) => m.id).filter((id) => id !== senderId));
  return { on: people.filter((p) => p.club_emails), off: people.filter((p) => !p.club_emails).length };
}

export async function sentToday(chapterId: string): Promise<number> {
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const db = serviceClient();
  if (db) {
    const { count, error } = await db.from("club_emails").select("id", { count: "exact", head: true }).eq("chapter_id", chapterId).gte("sent_at", since);
    if (error) throw new Error(error.message);
    return count ?? 0;
  }
  return ((await loadLocal()).club_emails ?? []).filter((e) => e.chapter_id === chapterId && e.sent_at >= since).length;
}

export type SentEmail = { id: string; subject: string; sender: string | null; recipients: number; sent_at: string };

export async function recentEmails(chapterId: string, limit = 10): Promise<SentEmail[]> {
  const db = serviceClient();
  if (db) {
    const { data, error } = await db
      .from("club_emails")
      .select("id, subject, recipients, sent_at, people(name)")
      .eq("chapter_id", chapterId)
      .order("sent_at", { ascending: false })
      .limit(limit);
    if (error) throw new Error(error.message);
    return (data ?? []).map((r) => {
      const p = r.people as unknown as { name: string } | null;
      return { id: r.id, subject: r.subject, recipients: r.recipients, sent_at: r.sent_at, sender: p?.name ?? null };
    });
  }
  const l = await loadLocal();
  return (l.club_emails ?? [])
    .filter((e) => e.chapter_id === chapterId)
    .sort((a, b) => b.sent_at.localeCompare(a.sent_at))
    .slice(0, limit)
    .map((e) => ({ id: e.id, subject: e.subject, recipients: e.recipients, sent_at: e.sent_at, sender: l.people?.find((p) => p.id === e.sender_id)?.name ?? null }));
}

async function logEmail(row: { chapter_id: string; sender_id: string; subject: string; body: string; recipients: number }) {
  const db = serviceClient();
  if (db) {
    const { error } = await db.from("club_emails").insert(row);
    if (error) throw new Error(error.message);
    return;
  }
  await mutate((l) => {
    (l.club_emails ??= []).push({ id: randomUUID(), sent_at: new Date().toISOString(), ...row });
  });
}

// ---------- Unsubscribe links ----------

function secret() {
  return process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || "local-dev-only";
}
export function unsubscribeToken(personId: string) {
  return createHmac("sha256", secret()).update(`club-emails:${personId}`).digest("base64url").slice(0, 32);
}
export function unsubscribeUrl(personId: string) {
  return `${SITE.url}/unsubscribe?p=${encodeURIComponent(personId)}&t=${unsubscribeToken(personId)}`;
}
export function checkUnsubscribe(personId: string, token: string) {
  const a = Buffer.from(unsubscribeToken(personId));
  const b = Buffer.from(String(token ?? ""));
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function clubEmailsOn(personId: string): Promise<boolean> {
  const db = serviceClient();
  if (db) {
    const { data } = await db.from("people").select("club_emails").eq("id", personId).maybeSingle();
    return (data as { club_emails?: boolean } | null)?.club_emails !== false;
  }
  return (await loadLocal()).people?.find((p) => p.id === personId)?.club_emails !== false;
}

export async function setClubEmailsOn(personId: string, on: boolean) {
  const db = serviceClient();
  if (db) {
    const { error } = await db.from("people").update({ club_emails: on }).eq("id", personId);
    if (error) throw new Error(error.message);
    return;
  }
  await mutate((l) => {
    const p = l.people?.find((x) => x.id === personId);
    if (p) p.club_emails = on;
  });
}

// ---------- Sending ----------

/** Display name for the From line: letters, numbers and simple punctuation only. */
function fromName(s: string) {
  return s.replace(/[^\p{L}\p{N} .,'&-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 60) || "Read Upstream";
}

export type SendResult = { status: "sent"; sent: number } | { status: "off" } | { status: "error"; error: string };

export async function sendClubEmail(c: Chapter, me: Person, subject: string, body: string): Promise<SendResult> {
  if (!emailOn()) return { status: "off" };
  if ((await sentToday(c.id)) >= DAILY_CAP) return { status: "error", error: `Your club can send ${DAILY_CAP} emails a day. Try again tomorrow.` };
  const { on } = await recipientsFor(c.id, me.id);
  if (!on.length) return { status: "error", error: "Nobody to email yet. Invite members first." };

  const clubUrl = `${SITE.url}/c/${c.slug}`;
  const paras = textToHtml(body);
  const emails = on.map((p) => {
    const unsub = unsubscribeUrl(p.id);
    const footer = `${me.name} sent this to ${c.name} on Read Upstream. Reply to write back to ${me.name}. Stop club emails: ${unsub}`;
    return {
      to: p.email,
      from: `"${fromName(`${me.name} via ${c.name}`)}" <club@mail.readupstream.org>`,
      replyTo: me.email,
      subject,
      text: `${body}\n\n--\n${me.name} sent this to ${c.name} on Read Upstream (${clubUrl}).\nReply to this email to write back to ${me.name}.\nStop club emails: ${unsub}`,
      html: simpleHtml([], { label: `Open ${c.name}`, url: clubUrl }, footer, paras),
      headers: { "List-Unsubscribe": `<${unsub.replace("/unsubscribe?", "/api/unsubscribe?")}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
    };
  });
  const sent = await sendBatch(emails);
  if (sent === "off") return { status: "off" };
  if (sent === 0) return { status: "error", error: "The email didn't go out. Please try again in a few minutes." };
  await logEmail({ chapter_id: c.id, sender_id: me.id, subject, body, recipients: sent });
  return { status: "sent", sent };
}
