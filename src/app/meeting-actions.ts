"use server";

import { cleanVideoUrl } from "@/lib/where";
import { getChapter } from "@/lib/db";
import { addMember, currentPerson, membersOf, personByEmail, roleIn } from "@/lib/members";
import { takesNewMembers } from "@/lib/clubs";
import {
  addQuestion as addQ,
  attendanceFor,
  deleteQuestion,
  detailsFor,
  getQuestion,
  questionsFor,
  setDetails,
  setQuestionHidden,
  setRsvp,
  setAttendance,
  setGuests,
  type Guest,
  setReview,
  setMeetingAddress,
  type Answer,
  type MeetingAddress,
  type Shown,
} from "@/lib/meetings";
import { revalidatePath } from "next/cache";
import { todayISO } from "@/lib/dates";
import { parseTime } from "@/lib/clubs";
import { trackMeeting } from "@/lib/connections";

type Result = { ok: true } | { ok: false; error: string };
const fail = (error: string): Result => ({ ok: false, error });

/** The signed-in member, their role, and the meeting, or an error message. */
async function access(slug: string, number: number) {
  const me = await currentPerson();
  if (!me) return { error: "Please sign in first." } as const;
  const c = await getChapter(slug);
  const m = c?.meetings.find((x) => x.number === number);
  if (!c || !m) return { error: "That meeting doesn't exist anymore." } as const;
  const role = await roleIn(c.id, me.id);
  if (!role) return { error: "Only members of this club can do that." } as const;
  const details = (await detailsFor([m.id]))[m.id];
  const canRun = role === "organizer" || details.host_id === me.id;
  return { me, c, m, role, details, canRun } as const;
}

export async function rsvp(slug: string, number: number, answer: Answer, guests: number): Promise<Result> {
  if (!["yes", "maybe", "no"].includes(answer)) return fail("Choose yes, maybe or no.");
  // Clubs taking new members: an answer from someone not in the club yet. Yes or maybe joins them;
  // no is just recorded, so the invitation on My Events shows it was answered.
  {
    const me = await currentPerson();
    const c = me ? await getChapter(slug) : null;
    const m = c?.meetings.find((x) => x.number === number);
    if (me && c && m && takesNewMembers(c) && !(await roleIn(c.id, me.id))) {
      if (answer === "no") {
        await setRsvp(m.id, me.id, "no", 0);
        return { ok: true };
      }
      await addMember(c.id, me.id, "member");
    }
  }
  const a = await access(slug, number);
  if ("error" in a) return fail(a.error!);
  const g = answer === "no" ? 0 : Math.max(0, Math.min(10, Math.floor(Number(guests) || 0)));
  try {
    await setRsvp(a.m.id, a.me.id, answer, g);
  } catch (e) {
    console.error("rsvp", e);
    return fail("We couldn't save that just now. Please try again.");
  }
  await trackMeeting(a.me.id, slug, a.m.id, "rsvp.set", { answer });
  return { ok: true };
}

export async function addQuestion(slug: string, number: number, body: string): Promise<Result> {
  const text = String(body ?? "").trim().replace(/\s+/g, " ").slice(0, 300);
  if (text.length < 3) return fail("Write a question first.");
  const a = await access(slug, number);
  if ("error" in a) return fail(a.error!);
  const existing = await questionsFor(a.m.id);
  if (existing.length >= 40) return fail("This meeting already has plenty of questions.");
  if (existing.some((q) => q.body.toLowerCase() === text.toLowerCase())) return fail("That question is already on the list.");
  await addQ(a.m.id, a.me.id, text);
  await trackMeeting(a.me.id, slug, a.m.id, "question.added", { question: text });
  return { ok: true };
}

/** Hide, show or delete a question. Authors can delete their own; organizers and the host can do all three. */
export async function changeQuestion(slug: string, number: number, id: string, change: "hide" | "show" | "delete"): Promise<Result> {
  const a = await access(slug, number);
  if ("error" in a) return fail(a.error!);
  const q = await getQuestion(id);
  if (!q || q.meeting_id !== a.m.id) return fail("That question is gone.");
  const mine = q.person_id === a.me.id;
  if (change === "delete" && (mine || a.canRun)) await deleteQuestion(id);
  else if (change !== "delete" && a.canRun) await setQuestionHidden(id, change === "hide");
  else return fail("Only the organizer or host can do that.");
  return { ok: true };
}

/** Place and start time: organizer or host. Host: organizer only. */
export async function saveMeetingDetails(
  slug: string,
  number: number,
  input: { place?: string; start_time?: string; host_id?: string | null; video_url?: string; address?: MeetingAddress | null },
): Promise<Result> {
  const a = await access(slug, number);
  if ("error" in a) return fail(a.error!);
  if (!a.canRun) return fail("Only the organizer or this meeting's host can change that.");
  const patch: { place?: string | null; start_time?: string | null; host_id?: string | null; video_url?: string | null } = {};
  // Virtual clubs have no place; in-person clubs have no video link.
  if (input.place !== undefined && !a.c.virtual) patch.place = input.place.trim().slice(0, 160) || null;
  if (input.video_url !== undefined && a.c.virtual) {
    const raw = input.video_url.trim();
    const url = raw ? cleanVideoUrl(raw) : null;
    if (raw && !url) return fail("That video link doesn't look right. Paste the full link, starting with https://");
    patch.video_url = url;
  }
  if (input.start_time !== undefined) {
    const t = input.start_time.trim();
    if (t && !parseTime(t)) return fail("Write the time like 7 PM or 10:30 AM.");
    patch.start_time = t ? t.toUpperCase().replace(/\s+/g, " ") : null;
  }
  if (input.host_id !== undefined) {
    if (a.role !== "organizer") return fail("Only an organizer can choose the host.");
    if (input.host_id && !(await membersOf(a.c.id)).some((x) => x.id === input.host_id)) return fail("The host has to be a member.");
    patch.host_id = input.host_id || null;
  }
  await setDetails(a.m.id, patch);
  if (patch.host_id !== undefined && patch.host_id !== a.details.host_id) {
    if (a.details.host_id) await trackMeeting(a.details.host_id, slug, a.m.id, "meeting.hosted", { hosting: false });
    if (patch.host_id) await trackMeeting(patch.host_id, slug, a.m.id, "meeting.hosted", { hosting: true });
  }
  if (input.address !== undefined && !a.c.virtual) {
    const text = String(input.address?.address ?? "").trim().replace(/\s+/g, " ").slice(0, 300);
    const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
    await setMeetingAddress(a.m.id, text ? { address: text, lat: n(input.address?.lat), lng: n(input.address?.lng) } : null);
  }
  return { ok: true };
}

/** Who came: organizer or host, on or after the meeting date. */
export async function saveAttendance(slug: string, number: number, personIds: string[], guests: Guest[] = [], finishedIds: string[] = []): Promise<Result> {
  const a = await access(slug, number);
  if ("error" in a) return fail(a.error!);
  if (!a.canRun) return fail("Only the organizer or this meeting's host can mark who came.");
  if (a.m.date > todayISO()) return fail("You can mark who came on the day of the meeting.");
  const members = await membersOf(a.c.id);
  const ids = new Set(members.map((x) => x.id));
  const before = new Set(await attendanceFor(a.m.id));
  const now = Array.from(new Set(personIds)).filter((id) => ids.has(id));
  // People who came but haven't joined: a name, and an email so it counts for them when they do.
  const cleaned: Guest[] = [];
  for (const g of (Array.isArray(guests) ? guests : []).slice(0, 60)) {
    const name = String(g?.name ?? "").trim().replace(/\s+/g, " ").slice(0, 80);
    const email = String(g?.email ?? "").trim().toLowerCase().slice(0, 254) || null;
    if (!name && !email) continue;
    if (!name) return fail("Add a name for each person who came.");
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(`${name}'s email doesn't look right.`);
    // Already a member: tick them instead of keeping them as a guest.
    const member = email ? await personByEmail(email) : null;
    if (member && ids.has(member.id)) {
      if (!now.includes(member.id)) now.push(member.id);
      continue;
    }
    if (!cleaned.some((x) => (email && x.email === email) || (!email && x.name === name))) cleaned.push({ name, email });
  }
  await setAttendance(a.m.id, now, (Array.isArray(finishedIds) ? finishedIds : []).filter((id) => now.includes(id)));
  await setGuests(a.m.id, cleaned);
  const marked = new Set(now);
  for (const id of marked) if (!before.has(id)) await trackMeeting(id, slug, a.m.id, "meeting.attended", { attended: true });
  for (const id of before) if (!marked.has(id)) await trackMeeting(id, slug, a.m.id, "meeting.attended", { attended: false });
  return { ok: true };
}

/** A member's own stars and short review, on or after the meeting date. */
export async function saveReview(
  slug: string,
  number: number,
  input: { finished: boolean; stars: number | null; review: string; shown?: Shown },
): Promise<Result> {
  const a = await access(slug, number);
  if ("error" in a) return fail(a.error!);
  if (a.m.date > todayISO()) return fail("Reviews open on the day of the meeting.");
  const finished = Boolean(input.finished);
  const stars = finished && input.stars ? Math.max(1, Math.min(5, Math.round(Number(input.stars)))) : null;
  if (finished && !stars) return fail("Choose a rating from 1 to 5.");
  const review = String(input.review ?? "").trim().slice(0, 600) || null;
  const shown: Shown = input.shown === "members" || input.shown === "anonymous" ? input.shown : "name";
  await setReview(a.m.id, a.me.id, { finished, stars, review, shown });
  await trackMeeting(a.me.id, slug, a.m.id, "book.finished", { finished, stars: stars ?? undefined, review: review ?? undefined });
  revalidatePath(`/c/${slug}/m/${number}`);
  return { ok: true };
}
