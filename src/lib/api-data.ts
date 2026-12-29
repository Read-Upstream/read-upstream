import "server-only";
import { getChapter, getListedChapters } from "./db";
import { BOOKS, LISTS, bookBySlug, coverFor, titleKey } from "./books";
import { MARATHONS } from "./marathons";
import { clubShape, meetingShape, siteUrl } from "./connections";
import { publicClub as visitorView } from "./clubs";
import { isUndated, todayISO } from "./dates";
import { clubsOf, roleIn } from "./members";
import { detailsFor, historyOf, myRsvps, reviewsFor, setReview, setRsvp, type Answer } from "./meetings";
import { trackMeeting } from "./connections";
import type { ChapterWithMeetings, Meeting } from "./types";
import type { Grant } from "./api";
import type { ReadAloudRow } from "./read-alouds";

/** Shapes for /api/v1 (docs/api.md). Only what the site already shows publicly, or the member's own data. */

/** A date known only to its month is sent as the 1st, so the real day never leaves the site. */
function monthOnly<M extends Pick<Meeting, "date" | "date_precision">>(m: M): M {
  return m.date_precision === "month" && !isUndated(m.date) ? { ...m, date: `${m.date.slice(0, 7)}-01` } : m;
}

function publicMeeting(c: ChapterWithMeetings, m: Meeting) {
  return {
    ...meetingShape(c, monthOnly(m)),
    date_precision: m.date_precision ?? "day",
    results: m.results,
  };
}

/**
 * A club as visitors see it: its city and the month of each meeting, never the day, time or schedule
 * (Jordan, 10 Dec; clubs.ts publicClub). Members' apps get exact dates from /me/meetings and webhooks.
 */
function publicClub(club: ChapterWithMeetings, withMeetings = false) {
  const today = todayISO();
  const c = visitorView(club);
  const past = c.meetings.filter((m) => m.date <= today);
  const next = c.meetings.find((m) => m.date > today && !m.imported) ?? null;
  return {
    ...clubShape(c),
    town: c.town,
    about: c.about,
    ages: c.ages,
    founded: c.founded,
    criteria: c.criteria,
    format: c.format,
    books_read: past.filter((m) => m.book_title).length,
    next_meeting: next ? publicMeeting(c, next) : null,
    ...(withMeetings ? { meetings: c.meetings.map((m) => publicMeeting(c, m)) } : {}),
  };
}

export async function listedClubs() {
  return (await getListedChapters()).map((c) => publicClub(c));
}

export async function clubBySlug(slug: string) {
  const c = await getChapter(slug);
  return c ? publicClub(c, true) : null;
}

export function publicBook(b: (typeof BOOKS)[number]) {
  return {
    id: b.id,
    slug: b.slug,
    title: b.t,
    author: b.a,
    year: b.y,
    isbn: b.isbn ?? null,
    lists: b.l,
    kids: b.k ?? null,
    cover_url: coverFor(b),
    url: `${siteUrl()}/books/${b.slug}`,
    full: `${siteUrl()}/books/${b.slug}/json`,
  };
}

export function searchBooks(q: string, list: string | null, limit: number, offset: number) {
  const key = titleKey(q);
  const needle = q.toLowerCase();
  const rows = BOOKS.filter(
    (b) => (!list || b.l.includes(list)) && (!q || titleKey(b.t).includes(key) || b.a.toLowerCase().includes(needle)),
  );
  return { total: rows.length, books: rows.slice(offset, offset + limit).map(publicBook) };
}

export function bookShape(slug: string) {
  const b = bookBySlug(slug);
  return b ? publicBook(b) : null;
}

export const publicLists = () => LISTS.map((l) => ({ ...l, books: BOOKS.filter((b) => b.l.includes(l.id)).length }));

export const publicMarathons = () =>
  MARATHONS.map((m) => ({
    id: m.id,
    title: m.title,
    shelf: m.shelf,
    about: m.about,
    edition: m.edition,
    estimated: m.estimated,
    url: `${siteUrl()}/marathons/${m.id}`,
    data: `${siteUrl()}/marathons/${m.id}.json`,
  }));

// ---------- The member's own data ----------

export async function memberClubs(personId: string) {
  const out = [];
  for (const c of await clubsOf(personId)) {
    const ch = await getChapter(c.slug);
    if (ch) out.push({ ...clubShape(ch), role: c.role });
  }
  return out;
}

export async function memberMeetings(grant: Grant, when: "upcoming" | "past" | "all") {
  const withReviews = grant.scopes.includes("reviews:read");
  const today = todayISO();
  const history = await historyOf(grant.person_id);
  const chapters = (await Promise.all((await clubsOf(grant.person_id)).map((c) => getChapter(c.slug)))).filter(
    (c): c is ChapterWithMeetings => Boolean(c),
  );
  const rows = chapters.flatMap((c) =>
    c.meetings
      .filter((m) => (when === "upcoming" ? m.date >= today && !m.imported : when === "past" ? m.date < today : true))
      .map((m) => ({ c, m })),
  );
  const ids = rows.map((r) => r.m.id);
  const [answers, details] = await Promise.all([myRsvps(grant.person_id, ids), detailsFor(ids)]);
  return rows
    .sort((a, b) => (when === "upcoming" ? a.m.date.localeCompare(b.m.date) : b.m.date.localeCompare(a.m.date)))
    .map(({ c, m }) => {
      const h = history[m.id];
      return {
        club: clubShape(c),
        meeting: meetingShape(c, m, details[m.id]?.start_time),
        rsvp: answers[m.id] ?? null,
        hosting: details[m.id]?.host_id === grant.person_id,
        attended: h?.attended ?? false,
        finished: h?.finished ?? null,
        ...(withReviews ? { stars: h?.stars ?? null } : {}),
      };
    });
}

/** Finds a meeting the member can act on. */
async function memberMeeting(personId: string, meetingId: string) {
  for (const c of await clubsOf(personId)) {
    const ch = await getChapter(c.slug);
    const m = ch?.meetings.find((x) => x.id === meetingId);
    if (ch && m && (await roleIn(ch.id, personId))) return { c: ch, m };
  }
  return null;
}

/** One entry of the member's read-aloud log, as the app that sent it sees it. */
export function readAloudShape(r: ReadAloudRow) {
  return {
    key: r.app_key,
    date: r.date,
    minutes: r.minutes,
    book: { title: r.title, author: r.author, slug: r.slug, url: r.slug ? `${siteUrl()}/books/${r.slug}` : null },
  };
}

type WriteResult = { ok: true; body: unknown } | { ok: false; status: number; error: string; message: string };

export async function apiRsvp(grant: Grant, meetingId: string, input: { answer?: unknown; guests?: unknown }): Promise<WriteResult> {
  const answer = input.answer as Answer;
  if (!["yes", "maybe", "no"].includes(answer)) return { ok: false, status: 400, error: "invalid_request", message: "answer must be yes, maybe or no." };
  const found = await memberMeeting(grant.person_id, meetingId);
  if (!found) return { ok: false, status: 404, error: "not_found", message: "No meeting with that id in this member's clubs." };
  if (found.m.date < todayISO()) return { ok: false, status: 409, error: "meeting_past", message: "RSVPs close once the meeting has happened." };
  const guests = answer === "no" ? 0 : Math.max(0, Math.min(10, Math.floor(Number(input.guests) || 0)));
  await setRsvp(found.m.id, grant.person_id, answer, guests);
  await trackMeeting(grant.person_id, found.c.slug, found.m.id, "rsvp.set", { answer });
  return { ok: true, body: { meeting: meetingShape(found.c, found.m), rsvp: answer, guests } };
}

export async function apiReview(
  grant: Grant,
  meetingId: string,
  input: { finished?: unknown; stars?: unknown; review?: unknown },
): Promise<WriteResult> {
  if (typeof input.finished !== "boolean") return { ok: false, status: 400, error: "invalid_request", message: "finished must be true or false." };
  const found = await memberMeeting(grant.person_id, meetingId);
  if (!found) return { ok: false, status: 404, error: "not_found", message: "No meeting with that id in this member's clubs." };
  if (found.m.date > todayISO()) return { ok: false, status: 409, error: "meeting_upcoming", message: "Reviews open on the day of the meeting." };
  const finished = input.finished;
  const stars = finished && input.stars != null ? Math.max(1, Math.min(5, Math.round(Number(input.stars)))) : null;
  if (finished && input.stars != null && !Number.isFinite(Number(input.stars)))
    return { ok: false, status: 400, error: "invalid_request", message: "stars must be 1 to 5." };
  const review = typeof input.review === "string" ? input.review.trim().slice(0, 600) || null : null;
  // A new review written through an app is public with the member's first name, like the site's default
  // (Jordan, 11 Dec). Updating one keeps who the member chose to show it to: an app can't see that choice.
  const prior = (await reviewsFor(found.m.id)).find((r) => r.person_id === grant.person_id);
  await setReview(found.m.id, grant.person_id, { finished, stars, review, shown: prior?.shown ?? "name" });
  await trackMeeting(grant.person_id, found.c.slug, found.m.id, "book.finished", { finished, stars: stars ?? undefined, review: review ?? undefined });
  return { ok: true, body: { meeting: meetingShape(found.c, found.m), finished, stars } };
}
