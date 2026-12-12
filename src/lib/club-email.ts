import "server-only";
import { zoneShort } from "./where";
import { createHmac, randomUUID, timingSafeEqual } from "crypto";
import { chapterPrivate, getChapter, getChapters, loadLocal, mutate, rawChapter, serviceClient, updateClub } from "./db";
import type { ChapterWithMeetings as Chapter } from "./types";
import { membersOf, openProposals, roleIn, type Person } from "./members";
import { detailsFor, type MeetingDetails } from "./meetings";
import { addDays, todayISO } from "./dates";
import { buildTemplate, type TemplateData, type TemplateKind, type TemplateMeeting } from "./email-templates";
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
    const { count, error } = await db.from("club_emails").select("id", { count: "exact", head: true }).eq("chapter_id", chapterId).gte("sent_at", since).gt("recipients", 0).neq("kind", "welcome");
    if (error) throw new Error(error.message);
    return count ?? 0;
  }
  return ((await loadLocal()).club_emails ?? []).filter((e) => e.chapter_id === chapterId && e.sent_at >= since && e.recipients > 0 && e.kind !== "welcome").length;
}

export type SentEmail = { id: string; subject: string; sender: string | null; recipients: number; sent_at: string };

export async function recentEmails(chapterId: string, limit = 10): Promise<SentEmail[]> {
  const db = serviceClient();
  if (db) {
    const { data, error } = await db
      .from("club_emails")
      .select("id, subject, recipients, sent_at, people!club_emails_sender_id_fkey(name)")
      .eq("chapter_id", chapterId)
      .gt("recipients", 0)
      .neq("kind", "welcome")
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
    .filter((e) => e.chapter_id === chapterId && e.recipients > 0 && e.kind !== "welcome")
    .sort((a, b) => b.sent_at.localeCompare(a.sent_at))
    .slice(0, limit)
    .map((e) => ({ id: e.id, subject: e.subject, recipients: e.recipients, sent_at: e.sent_at, sender: l.people?.find((p) => p.id === e.sender_id)?.name ?? null }));
}

type LogRow = {
  chapter_id: string;
  sender_id: string | null;
  subject: string;
  body: string;
  recipients: number;
  kind?: TemplateKind | "manual";
  meeting_id?: string | null;
  to_person?: string | null;
};

async function logEmail(row: LogRow) {
  const db = serviceClient();
  if (db) {
    const { error } = await db.from("club_emails").insert(row);
    if (error) throw new Error(error.message);
    return;
  }
  await mutate((l) => {
    (l.club_emails ??= []).push({ id: randomUUID(), sent_at: new Date().toISOString(), kind: "manual", ...row });
  });
}

/** Has this kind of email already gone out for this meeting (or to this person)? */
export async function alreadySent(chapterId: string, kind: TemplateKind, key: { meetingId?: string; toPerson?: string }): Promise<boolean> {
  const db = serviceClient();
  if (db) {
    let q = db.from("club_emails").select("id", { count: "exact", head: true }).eq("chapter_id", chapterId).eq("kind", kind);
    if (key.meetingId) q = q.eq("meeting_id", key.meetingId);
    if (key.toPerson) q = q.eq("to_person", key.toPerson);
    const { count, error } = await q;
    if (error) throw new Error(error.message);
    return (count ?? 0) > 0;
  }
  return ((await loadLocal()).club_emails ?? []).some(
    (e) =>
      e.chapter_id === chapterId &&
      e.kind === kind &&
      (!key.meetingId || e.meeting_id === key.meetingId) &&
      (!key.toPerson || e.to_person === key.toPerson),
  );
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

type SendOpts = {
  kind?: TemplateKind | "manual";
  meetingId?: string | null;
  /** Send to just these people (welcome); otherwise the whole club. Skips the daily cap. */
  only?: Contact[];
};

export async function sendClubEmail(c: Chapter, me: Person, subject: string, body: string, opts: SendOpts = {}): Promise<SendResult> {
  if (!emailOn()) return { status: "off" };
  if (!opts.only && (await sentToday(c.id)) >= DAILY_CAP) return { status: "error", error: `Your club can send ${DAILY_CAP} emails a day. Try again tomorrow.` };
  const on = opts.only ?? (await recipientsFor(c.id, me.id)).on;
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
  await logEmail({
    chapter_id: c.id,
    sender_id: me.id,
    subject,
    body,
    recipients: sent,
    kind: opts.kind ?? "manual",
    meeting_id: opts.meetingId ?? null,
    to_person: opts.only?.length === 1 ? opts.only[0].id : null,
  });
  return { status: "sent", sent };
}

// ---------- Templates ----------

/** Virtual clubs span time zones: "8 PM" -> "8 PM Mountain time". */
function withZone(time: string | null, c: Chapter) {
  return time && c.virtual && c.time_zone ? `${time} ${zoneShort(c.time_zone)} time` : time;
}

function toTemplateMeeting(
  c: Chapter,
  m: Chapter["meetings"][number] | undefined,
  details: Record<string, MeetingDetails>,
  names: Map<string, string>,
  clubVideo: string | null = null,
): TemplateMeeting | null {
  if (!m) return null;
  const d = details[m.id];
  return {
    id: m.id,
    number: m.number,
    date: m.date,
    title: m.book_title,
    author: m.book_author,
    time: withZone(d?.start_time ?? c.meeting_time, c),
    place: c.virtual ? null : d?.place ?? c.place,
    host: d?.host_id ? (names.get(d.host_id) ?? null) : null,
    online: c.virtual,
    // Club emails only go to members, so the link can go in them.
    video: c.virtual ? d?.video_url ?? clubVideo : null,
  };
}

/** Everything the templates need, from the club's current details. */
export async function templateData(c: Chapter, sender: Person, member?: string): Promise<TemplateData> {
  const today = todayISO();
  const live = c.meetings.filter((m) => !m.imported);
  const next = live.filter((m) => m.date >= today).sort((a, b) => a.date.localeCompare(b.date))[0];
  const last = live.filter((m) => m.date < today).sort((a, b) => b.date.localeCompare(a.date))[0];
  const ids = [next?.id, last?.id].filter(Boolean) as string[];
  const [details, members, proposals, priv] = await Promise.all([detailsFor(ids), membersOf(c.id), openProposals(c.id), chapterPrivate(c.slug)]);
  const names = new Map(members.map((m) => [m.id, m.name]));
  return {
    club: c.name,
    clubUrl: `${SITE.url}/c/${c.slug}`,
    voting: priv?.bookPicking === "vote",
    sender: sender.name,
    next: toTemplateMeeting(c, next, details, names, priv?.videoUrl ?? null),
    last: toTemplateMeeting(c, last, details, names, priv?.videoUrl ?? null),
    openProposals: proposals.length,
    member,
  };
}

// ---------- Automatic emails ----------

export type AutoEmails = { announce: boolean; recap: boolean; welcome: boolean };

export async function autoSettings(slug: string): Promise<{ auto: AutoEmails; senderId: string | null }> {
  const c = await rawChapter(slug);
  const a = c?.auto_emails ?? {};
  return { auto: { announce: Boolean(a.announce), recap: Boolean(a.recap), welcome: Boolean(a.welcome) }, senderId: c?.auto_sender_id ?? null };
}

/**
 * Turns automatic emails on or off; they come from whoever saved the setting.
 * Turning "next book" on starts with the next book set from now on, so a book
 * the club already knows about isn't announced again.
 */
export async function saveAutoSettings(c: Chapter, me: Person, auto: AutoEmails) {
  const before = (await autoSettings(c.slug)).auto;
  await updateClub(c.id, { auto_emails: auto, auto_sender_id: me.id });
  if (auto.announce && !before.announce) {
    const today = todayISO();
    for (const m of c.meetings.filter((x) => !x.imported && x.date >= today && x.book_title)) {
      if (!(await alreadySent(c.id, "announce", { meetingId: m.id })))
        await logEmail({ chapter_id: c.id, sender_id: me.id, subject: m.book_title!, body: "Already set when automatic emails were turned on.", recipients: 0, kind: "announce", meeting_id: m.id });
    }
  }
}

async function personById(id: string): Promise<Person | null> {
  const db = serviceClient();
  if (db) {
    const { data } = await db.from("people").select("id, email, name").eq("id", id).maybeSingle();
    return (data as Person | null) ?? null;
  }
  const p = (await loadLocal()).people?.find((x) => x.id === id);
  return p ? { id: p.id, email: p.email, name: p.name } : null;
}

/** The organizer automatic emails come from, if automatic emails of this kind are on and they're still an organizer. */
async function autoSender(c: Chapter, kind: keyof AutoEmails): Promise<Person | null> {
  const { auto, senderId } = await autoSettings(c.slug);
  if (!auto[kind] || !senderId) return null;
  if ((await roleIn(c.id, senderId)) !== "organizer") return null;
  return personById(senderId);
}

/** Announce the next book, once, if the club has "next book" emails on. */
export async function autoAnnounce(slug: string): Promise<"sent" | "skipped"> {
  if (!emailOn()) return "skipped";
  const c = await getChapter(slug);
  if (!c) return "skipped";
  const sender = await autoSender(c, "announce");
  if (!sender) return "skipped";
  const d = await templateData(c, sender);
  if (!d.next?.title || (await alreadySent(c.id, "announce", { meetingId: d.next.id }))) return "skipped";
  const t = buildTemplate(d.voting ? "picked" : "announce", d);
  const r = await sendClubEmail(c, sender, t.subject, t.body, { kind: "announce", meetingId: d.next.id });
  return r.status === "sent" ? "sent" : "skipped";
}

/** Welcome one new member, if the club has welcome emails on. */
export async function autoWelcome(slug: string, personId: string): Promise<"sent" | "skipped"> {
  if (!emailOn()) return "skipped";
  const c = await getChapter(slug);
  if (!c) return "skipped";
  const sender = await autoSender(c, "welcome");
  if (!sender || sender.id === personId) return "skipped";
  if (await alreadySent(c.id, "welcome", { toPerson: personId })) return "skipped";
  const [who] = await contacts([personId]);
  if (!who || !who.club_emails) return "skipped";
  const t = buildTemplate("welcome", await templateData(c, sender, who.name));
  const r = await sendClubEmail(c, sender, t.subject, t.body, { kind: "welcome", only: [who] });
  return r.status === "sent" ? "sent" : "skipped";
}

/** Daily: recaps for meetings in the last three days, and any next-book email that missed its moment. */
export async function sendDueAutoEmails(): Promise<{ recaps: number; announcements: number }> {
  let recaps = 0,
    announcements = 0;
  if (!emailOn()) return { recaps, announcements };
  const today = todayISO();
  const from = addDays(today, -3);
  for (const c of await getChapters()) {
    try {
      const recapSender = await autoSender(c, "recap");
      if (recapSender) {
        const d = await templateData(c, recapSender);
        if (d.last && d.last.date >= from && !(await alreadySent(c.id, "recap", { meetingId: d.last.id }))) {
          const t = buildTemplate("recap", d);
          if ((await sendClubEmail(c, recapSender, t.subject, t.body, { kind: "recap", meetingId: d.last.id })).status === "sent") recaps++;
        }
      }
      if ((await autoAnnounce(c.slug)) === "sent") announcements++;
    } catch (e) {
      console.error("auto emails", c.slug, e);
    }
  }
  return { recaps, announcements };
}
