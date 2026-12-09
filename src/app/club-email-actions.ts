"use server";

import { getChapter } from "@/lib/db";
import { currentPerson } from "@/lib/members";
import { BODY_MAX, SUBJECT_MAX, canEmailClub, checkUnsubscribe, saveAutoSettings, sendClubEmail, setClubEmailsOn } from "@/lib/club-email";
import { roleIn } from "@/lib/members";
import type { TemplateKind } from "@/lib/email-templates";

const KINDS: TemplateKind[] = ["announce", "details", "recap", "vote_open", "picked"];

type Result = { ok: true; sent: number } | { ok: false; error: string };

export async function emailClub(slug: string, subject: string, body: string, template?: { kind: TemplateKind; meetingId: string | null }): Promise<Result> {
  const s = String(subject ?? "").replace(/\s+/g, " ").trim();
  const b = String(body ?? "").replace(/\r\n/g, "\n").trim();
  if (!s) return { ok: false, error: "Add a subject." };
  if (s.length > SUBJECT_MAX) return { ok: false, error: `Keep the subject under ${SUBJECT_MAX} characters.` };
  if (b.length < 2) return { ok: false, error: "Write your message first." };
  if (b.length > BODY_MAX) return { ok: false, error: `Keep the message under ${BODY_MAX} characters.` };
  const me = await currentPerson();
  if (!me) return { ok: false, error: "Please sign in first." };
  const c = await getChapter(slug);
  if (!c) return { ok: false, error: "That club doesn't exist anymore." };
  if (!(await canEmailClub(c, me))) return { ok: false, error: "Only organizers, or the host of the next meeting, can email the club." };
  try {
    const kind = template && KINDS.includes(template.kind) ? template.kind : "manual";
    const meetingId = kind !== "manual" && c.meetings.some((m) => m.id === template?.meetingId) ? template!.meetingId : null;
    if (/\[(book|date|place|name)\]/.test(`${s} ${b}`)) return { ok: false, error: "Fill in the parts in [brackets] first." };
    const r = await sendClubEmail(c, me, s, b, { kind, meetingId });
    if (r.status === "off") return { ok: false, error: "Club emails aren't switched on for Read Upstream yet." };
    if (r.status === "error") return { ok: false, error: r.error };
    return { ok: true, sent: r.sent };
  } catch (e) {
    console.error("emailClub", e);
    return { ok: false, error: "We couldn't send that just now. Please try again." };
  }
}

export async function setClubEmails(on: boolean): Promise<{ ok: boolean }> {
  const me = await currentPerson();
  if (!me) return { ok: false };
  await setClubEmailsOn(me.id, Boolean(on));
  return { ok: true };
}

/** From the link at the bottom of a club email. Works without signing in. */
export async function unsubscribeClubEmails(personId: string, token: string): Promise<{ ok: boolean }> {
  if (!checkUnsubscribe(String(personId ?? ""), String(token ?? ""))) return { ok: false };
  await setClubEmailsOn(personId, false);
  return { ok: true };
}

export async function saveAutoEmails(slug: string, auto: { announce: boolean; recap: boolean; welcome: boolean }): Promise<{ ok: true } | { ok: false; error: string }> {
  const me = await currentPerson();
  if (!me) return { ok: false, error: "Please sign in first." };
  const c = await getChapter(slug);
  if (!c) return { ok: false, error: "That club doesn't exist anymore." };
  if ((await roleIn(c.id, me.id)) !== "organizer") return { ok: false, error: "Only organizers can change automatic emails." };
  try {
    await saveAutoSettings(c, me, { announce: Boolean(auto?.announce), recap: Boolean(auto?.recap), welcome: Boolean(auto?.welcome) });
  } catch (e) {
    console.error("saveAutoEmails", e);
    return { ok: false, error: "We couldn't save that just now. Please try again." };
  }
  return { ok: true };
}
