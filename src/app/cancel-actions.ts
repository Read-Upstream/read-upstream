"use server";

import { cancelMeetingRow, getChapter, saveMeeting } from "@/lib/db";
import { organizerAccess } from "@/lib/organizer";
import { currentPerson } from "@/lib/members";
import { clearRsvps } from "@/lib/meetings";
import { BODY_MAX, SUBJECT_MAX, recipientsFor, sendClubEmail } from "@/lib/club-email";
import { cancelPlan } from "@/lib/cancel-meeting";
import { UNDATED, todayISO } from "@/lib/dates";

export type CancelResult = { ok: true; sent: number | null } | { ok: false; error: string };

/**
 * Cancels a meeting, and emails the club first when the organizer pressed "Cancel and email" (never on its own).
 * The email goes before anything changes: if it fails, the meeting is still on and they can try again.
 * A cancellation skips the club's daily email cap: it's one email, about this meeting, sent by its organizer.
 */
export async function cancelMeetingAction(
  slug: string,
  key: string,
  number: number,
  keepBook: boolean,
  email: { subject: string; body: string } | null,
): Promise<CancelResult> {
  const view = await organizerAccess(slug, String(key ?? ""));
  if (!view) return { ok: false, error: "Only the club's organizers can cancel a meeting." };
  const c = view.chapter;
  const plan = cancelPlan(c, Math.round(Number(number)), todayISO());
  if ("error" in plan) return { ok: false, error: plan.error };

  let sent: number | null = null;
  if (email) {
    const s = String(email.subject ?? "").replace(/\s+/g, " ").trim();
    const b = String(email.body ?? "").replace(/\r\n/g, "\n").trim();
    if (!s) return { ok: false, error: "Add a subject." };
    if (s.length > SUBJECT_MAX) return { ok: false, error: `Keep the subject under ${SUBJECT_MAX} characters.` };
    if (b.length < 2) return { ok: false, error: "Write your message first." };
    if (b.length > BODY_MAX) return { ok: false, error: `Keep the message under ${BODY_MAX} characters.` };
    const me = await currentPerson();
    if (!me) return { ok: false, error: "Sign in to email the club. Replies come to your own inbox." };
    const full = await getChapter(slug);
    if (!full) return { ok: false, error: "That club doesn't exist anymore." };
    const { on } = await recipientsFor(c.id, me.id);
    if (!on.length) return { ok: false, error: "Nobody to email yet. Cancel without emailing instead." };
    try {
      const r = await sendClubEmail(full, me, s, b, { kind: "manual", meetingId: plan.m.id, only: on });
      if (r.status === "off") return { ok: false, error: "Club emails aren't switched on for Read Upstream yet. Cancel without emailing instead." };
      if (r.status === "error") return { ok: false, error: r.error };
      sent = r.sent;
    } catch (e) {
      console.error("cancelMeeting email", e);
      return { ok: false, error: "We couldn't send that just now. Nothing has changed yet, so please try again." };
    }
  }

  const { m, next, later, bookTo } = plan;
  if (keepBook && bookTo === "undated") {
    // Nothing comes after it: keep the meeting and its book, without a date, for the organizer to reschedule.
    await saveMeeting(c.id, { number: m.number, date: UNDATED, book_title: m.book_title, book_author: m.book_author, book_cover_url: m.book_cover_url });
    await clearRsvps(m.id);
  } else {
    await cancelMeetingRow(c.id, m.number, later.map((x) => x.number));
    if (keepBook && bookTo === "next" && next) {
      // The next meeting has now moved down into this meeting's number.
      await saveMeeting(c.id, { number: m.number, date: next.date, book_title: m.book_title, book_author: m.book_author, book_cover_url: m.book_cover_url });
    }
  }
  return { ok: true, sent };
}
