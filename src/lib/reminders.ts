import "server-only";
import { getChapters, loadLocal, mutate, rawChapter, serviceClient } from "./db";
import { videoLabel, zoneShort } from "./where";
import { membersOf } from "./members";
import { detailsFor, rsvpsFor } from "./meetings";
import { addDays, formatDate, todayISO } from "./dates";
import { emailOn, sendEmail, simpleHtml } from "./email";
import { SITE } from "./site";

/**
 * Reminder emails two days before each meeting. Runs once a day (Vercel cron).
 * Safe to run more than once: reminder_log records each email, so nobody gets two.
 */

type Contact = { id: string; email: string; name: string; email_reminders: boolean };

async function contacts(ids: string[]): Promise<Contact[]> {
  if (!ids.length) return [];
  const db = serviceClient();
  if (db) {
    const { data, error } = await db.from("people").select("id, email, name, email_reminders").in("id", ids);
    if (error) throw new Error(error.message);
    return (data ?? []).map((p) => ({ ...p, email_reminders: p.email_reminders !== false }));
  }
  return ((await loadLocal()).people ?? [])
    .filter((p) => ids.includes(p.id))
    .map((p) => ({ id: p.id, email: p.email, name: p.name, email_reminders: p.email_reminders !== false }));
}

async function alreadySent(meetingId: string): Promise<Set<string>> {
  const db = serviceClient();
  if (db) {
    const { data, error } = await db.from("reminder_log").select("person_id").eq("meeting_id", meetingId).eq("kind", "two_days");
    if (error) throw new Error(error.message);
    return new Set((data ?? []).map((r) => r.person_id as string));
  }
  return new Set(((await loadLocal()).reminder_log ?? []).filter((r) => r.meeting_id === meetingId).map((r) => r.person_id));
}

async function logSent(meetingId: string, personId: string) {
  const db = serviceClient();
  if (db) {
    await db.from("reminder_log").upsert({ meeting_id: meetingId, person_id: personId, kind: "two_days" }, { onConflict: "meeting_id,person_id,kind" });
    return;
  }
  await mutate((l) => {
    (l.reminder_log ??= []).push({ meeting_id: meetingId, person_id: personId, kind: "two_days", sent_at: new Date().toISOString() });
  });
}

export async function sendDueReminders(): Promise<{ status: "off" | "ok"; meetings: number; sent: number; failed: number }> {
  if (!emailOn()) return { status: "off", meetings: 0, sent: 0, failed: 0 };
  const target = addDays(todayISO(), 2);
  const clubs = await getChapters();
  let meetings = 0,
    sent = 0,
    failed = 0;
  for (const c of clubs) {
    for (const m of c.meetings.filter((x) => x.date === target && !x.imported)) {
      meetings++;
      const [members, rsvps, done, details] = await Promise.all([membersOf(c.id), rsvpsFor(m.id), alreadySent(m.id), detailsFor([m.id])]);
      const d = details[m.id];
      const answer = new Map(rsvps.map((r) => [r.person_id, r.answer]));
      const people = await contacts(members.map((x) => x.id).filter((id) => !done.has(id) && answer.get(id) !== "no"));
      const time = d.start_time ?? c.meeting_time;
      const place = c.virtual ? null : d.place ?? c.place;
      // Reminders only go to members, so virtual clubs' call link can go in them.
      const video = c.virtual ? d.video_url ?? (await rawChapter(c.slug))?.video_url ?? null : null;
      const zone = c.virtual && c.time_zone && time ? ` ${zoneShort(c.time_zone)} time` : "";
      const when = `${formatDate(m.date)}${time ? `, ${time}${zone}` : ""}`;
      const url = `${SITE.url}/c/${c.slug}/m/${m.number}`;
      const book = m.book_title ? `${m.book_title}${m.book_author ? ` by ${m.book_author}` : ""}` : "the book still to be chosen";
      for (const p of people.filter((x) => x.email_reminders)) {
        const a = answer.get(p.id);
        const status = a === "yes" ? "You said you're coming." : a === "maybe" ? "You said maybe. Let the group know if you can make it." : "Let the group know if you're coming.";
        const lines = [
          `Hi ${p.name},`,
          `${c.name} meets ${when}${c.virtual ? " virtually" : place ? ` at ${place}` : ""}. You're reading ${book}.`,
          ...(video ? [`${videoLabel(video)}: ${video}`] : []),
          status,
        ];
        const r = await sendEmail({
          to: p.email,
          subject: `${c.name}: ${m.book_title ?? "next meeting"}, ${formatDate(m.date, { year: false })}`,
          text: `${lines.join("\n\n")}\n\nRSVP and add questions: ${url}\n\nTurn off reminder emails in My Account: ${SITE.url}/me/settings`,
          html: simpleHtml(lines, { label: "RSVP and add questions", url }, `You get this because you're in ${c.name} on Read Upstream. Turn off reminder emails in My Account: ${SITE.url}/me/settings`),
        });
        if (r === "sent") {
          sent++;
          await logSent(m.id, p.id);
        } else failed++;
      }
    }
  }
  return { status: "ok", meetings, sent, failed };
}
