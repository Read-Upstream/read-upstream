import "server-only";
import { randomUUID } from "crypto";
import { loadLocal, mutate, serviceClient, type LocalDB } from "./db";
import { shownName } from "./names";

type NamedRow = { people: { name: string; last_initial?: boolean | null } | null };
/** How a member chose to show their name to their clubs (lib/names). */
const named = (r: NamedRow) => (r.people ? shownName(r.people.name, r.people.last_initial) : null);
const localName = (l: LocalDB, id: string | null) => {
  const p = id ? l.people?.find((x) => x.id === id) : null;
  return p ? shownName(p.name, p.last_initial) : null;
};

/**
 * The per-meeting page: place, start time and host for one meeting, RSVPs, and
 * questions members add before the meeting. Only the server reads these, and only
 * club members see them.
 */

export type Answer = "yes" | "maybe" | "no";
export type MeetingDetails = {
  place: string | null;
  start_time: string | null;
  host_id: string | null;
  /** Virtual clubs: a different video link for just this meeting. */
  video_url: string | null;
};
export type Rsvp = { person_id: string; name: string; answer: Answer; guests: number };
export type Question = { id: string; body: string; by: string | null; by_id: string | null; hidden: boolean; created_at: string };

const EMPTY: MeetingDetails = { place: null, start_time: null, host_id: null, video_url: null };

function must<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

// ---------- Details ----------

export async function detailsFor(meetingIds: string[]): Promise<Record<string, MeetingDetails>> {
  if (!meetingIds.length) return {};
  const db = serviceClient();
  const out: Record<string, MeetingDetails> = {};
  if (db) {
    const rows = must(
      await db.from("meetings").select("id, place, start_time, host_id, video_url").in("id", meetingIds),
    ) as (MeetingDetails & { id: string })[];
    for (const r of rows)
      out[r.id] = { place: r.place ?? null, start_time: r.start_time ?? null, host_id: r.host_id ?? null, video_url: r.video_url ?? null };
  } else {
    const l = await loadLocal();
    for (const r of l.meeting_details ?? []) if (meetingIds.includes(r.meeting_id)) out[r.meeting_id] = { place: r.place, start_time: r.start_time, host_id: r.host_id, video_url: r.video_url ?? null };
  }
  for (const id of meetingIds) out[id] ??= { ...EMPTY };
  return out;
}

export async function setDetails(meetingId: string, patch: Partial<MeetingDetails>) {
  const db = serviceClient();
  if (db) {
    must(await db.from("meetings").update(patch).eq("id", meetingId));
    return;
  }
  await mutate((l) => {
    l.meeting_details ??= [];
    let d = l.meeting_details.find((x) => x.meeting_id === meetingId);
    if (!d) {
      d = { meeting_id: meetingId, ...EMPTY };
      l.meeting_details.push(d);
    }
    Object.assign(d, patch);
  });
}

// ---------- Address (members only) ----------

export type MeetingAddress = { address: string; lat: number | null; lng: number | null };

/** This meeting's own address, when it isn't at the club's usual one. */
export async function meetingAddress(meetingId: string): Promise<MeetingAddress | null> {
  const db = serviceClient();
  if (db) {
    const { data, error } = await db.from("meeting_addresses").select("address, lat, lng").eq("meeting_id", meetingId).maybeSingle();
    if (error) {
      // Before migration 0017 has run.
      console.error("meeting_addresses", error.message);
      return null;
    }
    return (data as MeetingAddress | null) ?? null;
  }
  const r = ((await loadLocal()).meeting_addresses ?? []).find((x) => x.meeting_id === meetingId);
  return r ? { address: r.address, lat: r.lat, lng: r.lng } : null;
}

export async function setMeetingAddress(meetingId: string, a: MeetingAddress | null) {
  const db = serviceClient();
  if (db) {
    if (!a) must(await db.from("meeting_addresses").delete().eq("meeting_id", meetingId));
    else must(await db.from("meeting_addresses").upsert({ meeting_id: meetingId, ...a, updated_at: new Date().toISOString() }));
    return;
  }
  await mutate((l) => {
    l.meeting_addresses = (l.meeting_addresses ?? []).filter((x) => x.meeting_id !== meetingId);
    if (a) l.meeting_addresses.push({ meeting_id: meetingId, ...a, updated_at: new Date().toISOString() });
  });
}

/** A maps link for an address; opens the Maps app on phones. */
export function mapsUrl(address: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}

// ---------- RSVPs ----------

export async function rsvpsFor(meetingId: string): Promise<Rsvp[]> {
  const db = serviceClient();
  let rows: Rsvp[];
  if (db) {
    const data = must(
      await db.from("rsvps").select("person_id, answer, guests, updated_at, people(name, last_initial)").eq("meeting_id", meetingId).order("updated_at"),
    ) as unknown as { person_id: string; answer: Answer; guests: number; people: NamedRow["people"] }[];
    rows = data.map((r) => ({ person_id: r.person_id, answer: r.answer, guests: r.guests ?? 0, name: named(r) ?? "Member" }));
  } else {
    const l = await loadLocal();
    rows = (l.rsvps ?? [])
      .filter((r) => r.meeting_id === meetingId)
      .sort((a, b) => a.updated_at.localeCompare(b.updated_at))
      .map((r) => ({ person_id: r.person_id, answer: r.answer, guests: r.guests, name: localName(l, r.person_id) ?? "Member" }));
  }
  return rows;
}

/** My answers for several meetings at once (for the My clubs page). */
export async function myRsvps(personId: string, meetingIds: string[]): Promise<Record<string, Answer>> {
  if (!meetingIds.length) return {};
  const db = serviceClient();
  const out: Record<string, Answer> = {};
  if (db) {
    const rows = must(
      await db.from("rsvps").select("meeting_id, answer").eq("person_id", personId).in("meeting_id", meetingIds),
    ) as { meeting_id: string; answer: Answer }[];
    for (const r of rows) out[r.meeting_id] = r.answer;
  } else {
    for (const r of (await loadLocal()).rsvps ?? []) if (r.person_id === personId && meetingIds.includes(r.meeting_id)) out[r.meeting_id] = r.answer;
  }
  return out;
}

export async function setRsvp(meetingId: string, personId: string, answer: Answer, guests: number) {
  const row = { meeting_id: meetingId, person_id: personId, answer, guests, updated_at: new Date().toISOString() };
  const db = serviceClient();
  if (db) {
    must(await db.from("rsvps").upsert(row, { onConflict: "meeting_id,person_id" }));
    return;
  }
  await mutate((l) => {
    l.rsvps ??= [];
    const r = l.rsvps.find((x) => x.meeting_id === meetingId && x.person_id === personId);
    if (r) Object.assign(r, row);
    else l.rsvps.push(row);
  });
}

export function headCount(rsvps: Rsvp[]) {
  const yes = rsvps.filter((r) => r.answer === "yes");
  return {
    yes: yes.length,
    people: yes.reduce((n, r) => n + 1 + r.guests, 0),
    maybe: rsvps.filter((r) => r.answer === "maybe").length,
    no: rsvps.filter((r) => r.answer === "no").length,
  };
}

// ---------- Questions ----------

export async function questionsFor(meetingId: string): Promise<Question[]> {
  const db = serviceClient();
  if (db) {
    const data = must(
      await db
        .from("meeting_questions")
        .select("id, body, person_id, hidden, created_at, people(name, last_initial)")
        .eq("meeting_id", meetingId)
        .order("created_at"),
    ) as unknown as { id: string; body: string; person_id: string | null; hidden: boolean; created_at: string; people: NamedRow["people"] }[];
    return data.map((q) => ({ id: q.id, body: q.body, by: named(q), by_id: q.person_id, hidden: q.hidden, created_at: q.created_at }));
  }
  const l = await loadLocal();
  return (l.meeting_questions ?? [])
    .filter((q) => q.meeting_id === meetingId)
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map((q) => ({ id: q.id, body: q.body, by: localName(l, q.person_id), by_id: q.person_id, hidden: q.hidden, created_at: q.created_at }));
}

export async function addQuestion(meetingId: string, personId: string, body: string) {
  const row = { meeting_id: meetingId, person_id: personId, body, hidden: false };
  const db = serviceClient();
  if (db) {
    must(await db.from("meeting_questions").insert(row));
    return;
  }
  await mutate((l) => {
    (l.meeting_questions ??= []).push({ ...row, id: randomUUID(), created_at: new Date().toISOString() });
  });
}

export async function getQuestion(id: string): Promise<{ meeting_id: string; person_id: string | null } | null> {
  const db = serviceClient();
  if (db) return must(await db.from("meeting_questions").select("meeting_id, person_id").eq("id", id).maybeSingle());
  return (await loadLocal()).meeting_questions?.find((q) => q.id === id) ?? null;
}

export async function setQuestionHidden(id: string, hidden: boolean) {
  const db = serviceClient();
  if (db) {
    must(await db.from("meeting_questions").update({ hidden }).eq("id", id));
    return;
  }
  await mutate((l) => {
    const q = l.meeting_questions?.find((x) => x.id === id);
    if (q) q.hidden = hidden;
  });
}

export async function deleteQuestion(id: string) {
  const db = serviceClient();
  if (db) {
    must(await db.from("meeting_questions").delete().eq("id", id));
    return;
  }
  await mutate((l) => {
    l.meeting_questions = (l.meeting_questions ?? []).filter((q) => q.id !== id);
  });
}

/** Prompts that fit almost any book, offered when a meeting has no questions yet. */
// ---------- Attendance ----------

export async function attendanceFor(meetingId: string): Promise<string[]> {
  return (await attendanceRows(meetingId)).map((r) => r.person_id);
}

/** Who came, and which of them the organizer or host ticked as having finished the book (0047). */
export async function attendanceRows(meetingId: string): Promise<{ person_id: string; finished: boolean }[]> {
  const db = serviceClient();
  if (db) {
    const { data, error } = await db.from("attendance").select("person_id, finished").eq("meeting_id", meetingId);
    if (!error) return (data as { person_id: string; finished: boolean | null }[]).map((r) => ({ person_id: r.person_id, finished: Boolean(r.finished) }));
    // Before migration 0047.
    const rows = must(await db.from("attendance").select("person_id").eq("meeting_id", meetingId)) as { person_id: string }[];
    return rows.map((r) => ({ person_id: r.person_id, finished: false }));
  }
  return ((await loadLocal()).attendance ?? []).filter((a) => a.meeting_id === meetingId).map((a) => ({ person_id: a.person_id, finished: Boolean(a.finished) }));
}

/** Replace who came to a meeting, and who of them finished the book. */
export async function setAttendance(meetingId: string, personIds: string[], finishedIds: string[] = []) {
  const done = new Set(finishedIds);
  const db = serviceClient();
  if (db) {
    must(await db.from("attendance").delete().eq("meeting_id", meetingId));
    if (personIds.length)
      must(await db.from("attendance").insert(personIds.map((person_id) => ({ meeting_id: meetingId, person_id, ...(done.size ? { finished: done.has(person_id) } : {}) }))));
    return;
  }
  await mutate((l) => {
    const now = new Date().toISOString();
    l.attendance = (l.attendance ?? []).filter((a) => a.meeting_id !== meetingId);
    l.attendance.push(...personIds.map((person_id) => ({ meeting_id: meetingId, person_id, marked_at: now, finished: done.has(person_id) })));
  });
}

// ---------- People who came but aren't members yet ----------

/** Someone who came to a meeting before they joined the club (0039). The email lets it count for them once they join. */
export type Guest = { name: string; email: string | null };

export async function guestsFor(meetingId: string): Promise<Guest[]> {
  const db = serviceClient();
  if (db) {
    const rows = must(await db.from("meeting_guests").select("name, email").eq("meeting_id", meetingId).order("created_at")) as Guest[];
    return rows.map((r) => ({ name: r.name, email: r.email ?? null }));
  }
  return ((await loadLocal()).meeting_guests ?? []).filter((g) => g.meeting_id === meetingId).map((g) => ({ name: g.name, email: g.email }));
}

/** Replace the not-yet-members who came to a meeting. */
export async function setGuests(meetingId: string, guests: Guest[]) {
  const db = serviceClient();
  if (db) {
    must(await db.from("meeting_guests").delete().eq("meeting_id", meetingId));
    if (guests.length) must(await db.from("meeting_guests").insert(guests.map((g) => ({ meeting_id: meetingId, name: g.name, email: g.email }))));
    return;
  }
  await mutate((l) => {
    const now = new Date().toISOString();
    l.meeting_guests = (l.meeting_guests ?? []).filter((g) => g.meeting_id !== meetingId);
    l.meeting_guests.push(...guests.map((g) => ({ id: randomUUID(), meeting_id: meetingId, name: g.name, email: g.email, created_at: now })));
  });
}

/**
 * When someone joins a club, any of its meetings they were marked at as a guest (by their email) become
 * attended meetings of theirs. Returns the meeting ids claimed.
 */
export async function claimGuestSpots(chapterId: string, personId: string, email: string): Promise<string[]> {
  const e = email.trim().toLowerCase();
  if (!e) return [];
  const db = serviceClient();
  if (db) {
    const meetings = must(await db.from("meetings").select("id").eq("chapter_id", chapterId)) as { id: string }[];
    if (!meetings.length) return [];
    const rows = must(
      await db.from("meeting_guests").select("id, meeting_id").in("meeting_id", meetings.map((m) => m.id)).ilike("email", e),
    ) as { id: string; meeting_id: string }[];
    if (!rows.length) return [];
    const ids = Array.from(new Set(rows.map((r) => r.meeting_id)));
    must(await db.from("attendance").upsert(ids.map((meeting_id) => ({ meeting_id, person_id: personId })), { onConflict: "meeting_id,person_id" }));
    must(await db.from("meeting_guests").delete().in("id", rows.map((r) => r.id)));
    return ids;
  }
  let ids: string[] = [];
  await mutate((l) => {
    const mine = new Set(l.meetings.filter((m) => m.chapter_id === chapterId).map((m) => m.id));
    const hits = (l.meeting_guests ?? []).filter((g) => mine.has(g.meeting_id) && g.email?.toLowerCase() === e);
    ids = Array.from(new Set(hits.map((g) => g.meeting_id)));
    l.meeting_guests = (l.meeting_guests ?? []).filter((g) => !hits.includes(g));
    l.attendance ??= [];
    const now = new Date().toISOString();
    for (const id of ids)
      if (!l.attendance.some((a) => a.meeting_id === id && a.person_id === personId)) l.attendance.push({ meeting_id: id, person_id: personId, marked_at: now });
  });
  return ids;
}

// ---------- Member reviews ----------

/** Who sees a member's take: their club only, everyone with their name, or everyone without it. */
export type Shown = "members" | "name" | "anonymous";
/** Visitors see only a reviewer's first name (Jordan, 11 Dec); members of the club see the full name. */
export const firstName = (name: string | null | undefined) => name?.trim().split(/\s+/)[0] || null;
export type Review = { person_id: string; name: string; finished: boolean; stars: number | null; review: string | null; shown: Shown; updated_at: string };

export async function reviewsFor(meetingId: string): Promise<Review[]> {
  const db = serviceClient();
  if (db) {
    const data = must(
      await db.from("member_reviews").select("person_id, finished, stars, review, shown, updated_at, people(name, last_initial)").eq("meeting_id", meetingId).order("updated_at"),
    ) as unknown as (Omit<Review, "name"> & NamedRow)[];
    return data.map((r) => ({ person_id: r.person_id, finished: r.finished, stars: r.stars, review: r.review, shown: r.shown ?? "members", updated_at: r.updated_at, name: named(r) ?? "Member" }));
  }
  const l = await loadLocal();
  return (l.member_reviews ?? [])
    .filter((r) => r.meeting_id === meetingId)
    .map((r) => ({ ...r, shown: r.shown ?? "members", name: localName(l, r.person_id) ?? "Member" }));
}

export type PublicTake = { text: string | null; by: string | null; stars: number | null; at: string };
/** Reviews and star ratings members chose to show to everyone, by meeting. The name only when they chose it.
 *  A take with stars and no words is included (text null); callers that quote words filter on text. */
export async function publicReviewsFor(meetingIds: string[]): Promise<Record<string, PublicTake[]>> {
  const out: Record<string, PublicTake[]> = {};
  if (!meetingIds.length) return out;
  type R = { meeting_id: string; review: string | null; stars: number | null; shown: Shown | null; name: string | null; updated_at: string };
  let rows: R[] = [];
  const db = serviceClient();
  if (db) {
    const { data, error } = await db
      .from("member_reviews")
      .select("meeting_id, review, stars, shown, updated_at, people(name)")
      .in("meeting_id", meetingIds)
      .in("shown", ["name", "anonymous"])
      .order("updated_at");
    if (error) {
      // Before migration 0017 has run.
      console.error("public reviews", error.message);
      return out;
    }
    rows = (data as unknown as (Omit<R, "name"> & { people: { name: string } | null })[]).map((r) => ({ ...r, name: r.people?.name ?? null }));
  } else {
    const l = await loadLocal();
    rows = (l.member_reviews ?? [])
      .filter((r) => meetingIds.includes(r.meeting_id) && (r.shown === "name" || r.shown === "anonymous"))
      .map((r) => ({ ...r, shown: r.shown ?? null, name: l.people?.find((p) => p.id === r.person_id)?.name ?? null }));
  }
  for (const r of rows) {
    const text = r.review?.trim() || null;
    if (!text && !r.stars) continue;
    (out[r.meeting_id] ??= []).push({ text, by: r.shown === "name" ? firstName(r.name) : null, stars: r.stars, at: r.updated_at });
  }
  return out;
}

/** What each member who finished thought, by meeting, for "What we've read" on the club page.
 *  Members see everyone's stars and review with names (as on the meeting page); visitors see only the
 *  ones members chose to show everyone, named only when they chose that. */
export type Take = { by: string | null; stars: number | null; review: string | null };
export async function takesFor(meetingIds: string[], member: boolean): Promise<Record<string, Take[]>> {
  const out: Record<string, Take[]> = {};
  if (!meetingIds.length) return out;
  type R = { meeting_id: string; finished: boolean; stars: number | null; review: string | null; shown: Shown | null; name: string | null; updated_at: string };
  let rows: R[] = [];
  const db = serviceClient();
  if (db) {
    const { data, error } = await db
      .from("member_reviews")
      .select("meeting_id, finished, stars, review, shown, updated_at, people(name)")
      .in("meeting_id", meetingIds)
      .order("updated_at");
    if (error) {
      console.error("takes", error.message);
      return out;
    }
    rows = (data as unknown as (Omit<R, "name"> & { people: { name: string } | null })[]).map((r) => ({ ...r, name: r.people?.name ?? null }));
  } else {
    const l = await loadLocal();
    rows = (l.member_reviews ?? [])
      .filter((r) => meetingIds.includes(r.meeting_id))
      .map((r) => ({ ...r, shown: r.shown ?? null, name: l.people?.find((p) => p.id === r.person_id)?.name ?? null }));
  }
  for (const r of rows) {
    if (!r.finished || (!r.stars && !r.review?.trim())) continue;
    const shown = r.shown ?? "members";
    if (!member && shown === "members") continue;
    const by = member ? r.name ?? "A member" : shown === "name" ? firstName(r.name) : null;
    (out[r.meeting_id] ??= []).push({ by, stars: r.stars, review: r.review?.trim() || null });
  }
  return out;
}

export async function setReview(meetingId: string, personId: string, r: { finished: boolean; stars: number | null; review: string | null; shown: Shown }) {
  const row = { meeting_id: meetingId, person_id: personId, ...r, updated_at: new Date().toISOString() };
  const db = serviceClient();
  if (db) {
    must(await db.from("member_reviews").upsert(row, { onConflict: "meeting_id,person_id" }));
    return;
  }
  await mutate((l) => {
    l.member_reviews = (l.member_reviews ?? []).filter((x) => !(x.meeting_id === meetingId && x.person_id === personId));
    l.member_reviews.push(row);
  });
}

// ---------- A member's history ----------

export type HistoryEntry = { meeting_id: string; attended: boolean; finished: boolean | null; stars: number | null; review: string | null; shown: Shown | null };

/** Meetings a person came to or reviewed, keyed by meeting id. */
export async function historyOf(personId: string): Promise<Record<string, HistoryEntry>> {
  const db = serviceClient();
  let att: { meeting_id: string }[] = [];
  let rev: { meeting_id: string; finished: boolean; stars: number | null; review: string | null; shown?: Shown | null }[] = [];
  if (db) {
    [att, rev] = await Promise.all([
      db.from("attendance").select("meeting_id").eq("person_id", personId).then((r) => (r.data ?? []) as { meeting_id: string }[]),
      db.from("member_reviews").select("meeting_id, finished, stars, review, shown").eq("person_id", personId).then((r) => (r.data ?? []) as typeof rev),
    ]);
  } else {
    const l = await loadLocal();
    att = (l.attendance ?? []).filter((a) => a.person_id === personId);
    rev = (l.member_reviews ?? []).filter((r) => r.person_id === personId);
  }
  const out: Record<string, HistoryEntry> = {};
  for (const a of att) out[a.meeting_id] = { meeting_id: a.meeting_id, attended: true, finished: null, stars: null, review: null, shown: null };
  for (const r of rev) out[r.meeting_id] = { meeting_id: r.meeting_id, attended: out[r.meeting_id]?.attended ?? false, finished: r.finished, stars: r.stars, review: r.review?.trim() || null, shown: r.shown ?? "members" };
  return out;
}

/** Clears a meeting's RSVPs, e.g. when it is cancelled and its book waits for a new date. */
export async function clearRsvps(meetingId: string) {
  const db = serviceClient();
  if (db) {
    must(await db.from("rsvps").delete().eq("meeting_id", meetingId));
    return;
  }
  await mutate((l) => {
    l.rsvps = (l.rsvps ?? []).filter((r) => r.meeting_id !== meetingId);
  });
}

// ---------- Claiming past meetings ----------

/** One past meeting, as a member says it was for them: came, read the book, and their rating (halves allowed). */
export type PastClaim = { meeting_id: string; came: boolean; finished: boolean; stars: number | null };

/**
 * A member's own record of past meetings (Jordan, 12 Dec: members of a club that brought its history claim which
 * books they read and which meetings they came to). Changes only their own rows: attendance they add keeps any tick
 * an organizer gave it, and a review keeps its words and who sees it. Unticking "read it" on a review with words
 * keeps the words. New ratings are seen by the club only, until the member shares them from the meeting page.
 */
export async function savePastClaims(personId: string, claims: PastClaim[]) {
  if (!claims.length) return;
  const ids = claims.map((c) => c.meeting_id);
  const came = claims.filter((c) => c.came).map((c) => c.meeting_id);
  const gone = claims.filter((c) => !c.came).map((c) => c.meeting_id);
  const now = new Date().toISOString();
  const db = serviceClient();
  if (db) {
    if (came.length)
      must(await db.from("attendance").upsert(came.map((meeting_id) => ({ meeting_id, person_id: personId })), { onConflict: "meeting_id,person_id", ignoreDuplicates: true }));
    if (gone.length) must(await db.from("attendance").delete().eq("person_id", personId).in("meeting_id", gone));
    const had = must(await db.from("member_reviews").select("meeting_id, review").eq("person_id", personId).in("meeting_id", ids)) as { meeting_id: string; review: string | null }[];
    const words = new Set(had.filter((r) => r.review?.trim()).map((r) => r.meeting_id));
    const hadRow = new Set(had.map((r) => r.meeting_id));
    const read = claims.filter((c) => c.finished || words.has(c.meeting_id));
    for (const c of read) {
      const row = { finished: c.finished, stars: c.finished ? c.stars : null, updated_at: now };
      if (hadRow.has(c.meeting_id)) must(await db.from("member_reviews").update(row).eq("meeting_id", c.meeting_id).eq("person_id", personId));
      else must(await db.from("member_reviews").insert({ meeting_id: c.meeting_id, person_id: personId, review: null, shown: "members", ...row }));
    }
    const drop = claims.filter((c) => !c.finished && hadRow.has(c.meeting_id) && !words.has(c.meeting_id)).map((c) => c.meeting_id);
    if (drop.length) must(await db.from("member_reviews").delete().eq("person_id", personId).in("meeting_id", drop));
    return;
  }
  await mutate((l) => {
    l.attendance ??= [];
    l.member_reviews ??= [];
    for (const c of claims) {
      const has = l.attendance.some((a) => a.meeting_id === c.meeting_id && a.person_id === personId);
      if (c.came && !has) l.attendance.push({ meeting_id: c.meeting_id, person_id: personId, marked_at: now });
      if (!c.came) l.attendance = l.attendance.filter((a) => !(a.meeting_id === c.meeting_id && a.person_id === personId));
      const r: NonNullable<LocalDB["member_reviews"]>[number] | undefined = l.member_reviews.find((x) => x.meeting_id === c.meeting_id && x.person_id === personId);
      if (c.finished) {
        if (r) Object.assign(r, { finished: true, stars: c.stars, updated_at: now });
        else l.member_reviews.push({ meeting_id: c.meeting_id, person_id: personId, finished: true, stars: c.stars, review: null, shown: "members", updated_at: now });
      } else if (r) {
        if (r.review?.trim()) Object.assign(r, { finished: false, stars: null, updated_at: now });
        else l.member_reviews = l.member_reviews.filter((x) => x !== r);
      }
    }
  });
}

/**
 * Ratings a club brought with its history, held for whoever claims the club with its organizer link (0049: Man Book
 * Club, held for Micah). They become that person's own ratings of those books (read, not necessarily came), and the
 * meetings' fixed club_rating is cleared, so from then on the club's numbers come from its members. Runs once.
 */
export async function releaseHeldRatings(chapterId: string, personId: string): Promise<number> {
  const now = new Date().toISOString();
  const db = serviceClient();
  if (db) {
    const c = (await db.from("chapters").select("held_ratings").eq("id", chapterId).maybeSingle()).data as { held_ratings?: boolean } | null;
    if (!c?.held_ratings) return 0;
    const rated = must(await db.from("meetings").select("id, club_rating").eq("chapter_id", chapterId).not("club_rating", "is", null)) as { id: string; club_rating: number }[];
    if (rated.length)
      must(
        await db.from("member_reviews").upsert(
          rated.map((m) => ({ meeting_id: m.id, person_id: personId, finished: true, stars: Math.round(Number(m.club_rating) * 2) / 2, review: null, shown: "members", updated_at: now })),
          { onConflict: "meeting_id,person_id", ignoreDuplicates: true },
        ),
      );
    must(await db.from("meetings").update({ club_rating: null }).eq("chapter_id", chapterId).not("club_rating", "is", null));
    must(await db.from("chapters").update({ held_ratings: false }).eq("id", chapterId));
    return rated.length;
  }
  let n = 0;
  await mutate((l) => {
    const c = l.chapters.find((x) => x.id === chapterId);
    if (!c?.held_ratings) return;
    l.member_reviews ??= [];
    for (const m of l.meetings.filter((x) => x.chapter_id === chapterId && x.club_rating != null)) {
      if (!l.member_reviews.some((r) => r.meeting_id === m.id && r.person_id === personId))
        l.member_reviews.push({ meeting_id: m.id, person_id: personId, finished: true, stars: Math.round(Number(m.club_rating) * 2) / 2, review: null, shown: "members", updated_at: now });
      m.club_rating = null;
      n++;
    }
    c.held_ratings = false;
  });
  return n;
}
