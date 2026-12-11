import "server-only";
import { mergeRatings } from "./rating-merge";
import { loadLocal, serviceClient, type OrganizerView } from "./db";
import { detailsFor, questionsFor, type Answer } from "./meetings";
import { membersOf, openProposals, type Member } from "./members";
import { signupsFor } from "./signups";
import { addDays, isUndated, todayISO } from "./dates";
import { genreLabel, GENRES, type GenreCode } from "./genres";
import { tagById } from "./tag-list";
import { tagsForTitle, topTags } from "./tags";
import type { Meeting } from "./types";

/**
 * The organizer dashboard (/c/[slug]/dashboard): one club's reading history, attendance,
 * upcoming dates, members, book picking and growth, worked out from what the club already records.
 * Organizers only. Everything here is read-only.
 */

const RECENT = 12; // "last 12 meetings" for finish rate, attendance and member counts
const CHART = 24; // meetings in the attendance chart
const QUIET_AFTER = 3; // marked meetings in a row missed before a member counts as drifting

type Rating = { meeting_id: string; finished: boolean; stars: number | null };
type Rsvp = { meeting_id: string; person_id: string; answer: Answer };

export type Upcoming = {
  number: number;
  date: string | null; // null: no date set yet
  title: string | null;
  author: string | null;
  cover: string | null;
  time: string | null;
  place: string | null;
  host: string | null;
  questions: number;
  rsvp: { yes: number; maybe: number; no: number; none: number; noneNames: string[] };
  missing: string[];
};

export type BookStat = { number: number; title: string; date: string; rating: number | null; rated: number; finishRate: number | null };

export type MemberStat = {
  id: string;
  name: string;
  role: Member["role"];
  came: number; // of the last RECENT marked meetings
  streak: number;
  reviews: number;
  lastCame: string | null;
  quiet: boolean;
};

/** Clubs with fewer past meetings than this see the getting-started view. */
export const NEW_CLUB_MEETINGS = 4;

export type Step = { label: string; done: boolean; actionable?: boolean; href: "details" | "members" | "meetings" | "next" | "invite"; hint: string };
export type Sign = { label: string; good: boolean | null; detail: string; tip: string | null };

/** One past meeting in the dashboard's Meetings table. */
export type MeetingStat = { number: number; date: string; title: string | null; came: number | null; rated: number; finished: number; stars: number | null; questions: number };

export type Starter = {
  steps: Step[];
  signs: Sign[];
  newest: { name: string; joined: string }[];
  signupsLatest: { label: string; at: string }[];
};

export type Dashboard = {
  since: string | null;
  booksRead: number;
  /** Average rating across every book that has one (club's own past rating, else members' stars). */
  rating: { value: number | null; books: number };
  finish: { rate: number | null; meetings: number };
  attendance: { avg: number | null; prevAvg: number | null; marked: number };
  active: { count: number; of: number };
  next: Upcoming | null;
  later: Upcoming[];
  undatedLater: number;
  chart: { number: number; date: string; title: string | null; count: number; avg: number }[];
  best: { count: number; title: string | null; date: string } | null;
  years: { year: number; books: number }[];
  genres: { code: GenreCode | "?"; label: string; books: number; target: number | null }[];
  tagged: number;
  topTags: string[];
  topRated: BookStat[];
  leastFinished: BookStat[];
  members: MemberStat[];
  picking: {
    mode: OrganizerView["bookPicking"];
    open: number;
    proposers: number;
    voters: number;
    leading: { title: string; votes: number } | null;
  };
  growth: { newThisYear: number; total: number; cameBack: number | null; newcomers: number; /** Days until the first meeting, for a club that hasn't met. */ firstIn: number | null };
  signups: { total: number; last30: number; weeks: { week: string; count: number }[] } | null;
  /** Set while the club has had fewer than NEW_CLUB_MEETINGS meetings. */
  starter: Starter | null;
  /** Every past meeting, newest first: who came, who finished, the rating and the questions (the Meetings table). */
  history: MeetingStat[];
};

async function chunked<T>(ids: string[], get: (part: string[]) => Promise<T[]>): Promise<T[]> {
  const out: T[] = [];
  for (let i = 0; i < ids.length; i += 100) out.push(...(await get(ids.slice(i, i + 100))));
  return out;
}

async function loadRows(meetingIds: string[]) {
  const db = serviceClient();
  if (db) {
    const q = async <T,>(table: string, cols: string, part: string[]): Promise<T[]> => {
      const { data, error } = await db.from(table).select(cols).in("meeting_id", part);
      if (error) {
        console.error(table, error.message);
        return [];
      }
      return (data ?? []) as T[];
    };
    const [attendance, reviews, ratings, rsvps, questions] = await Promise.all([
      chunked(meetingIds, (p) => q<{ meeting_id: string; person_id: string }>("attendance", "meeting_id, person_id", p)),
      chunked(meetingIds, (p) => q<Rating & { person_id: string }>("member_reviews", "meeting_id, person_id, finished, stars", p)),
      chunked(meetingIds, (p) => q<Rating & { updated_at: string }>("ratings", "meeting_id, finished, stars, updated_at", p)),
      chunked(meetingIds, (p) => q<Rsvp>("rsvps", "meeting_id, person_id, answer", p)),
      chunked(meetingIds, (p) => q<{ meeting_id: string; hidden: boolean }>("meeting_questions", "meeting_id, hidden", p)),
    ]);
    return { attendance, reviews, ratings, rsvps, questions };
  }
  const l = await loadLocal();
  const has = (r: { meeting_id: string }) => meetingIds.includes(r.meeting_id);
  return {
    attendance: (l.attendance ?? []).filter(has),
    reviews: (l.member_reviews ?? []).filter(has),
    ratings: l.ratings.filter(has),
    rsvps: (l.rsvps ?? []).filter(has),
    questions: (l.meeting_questions ?? []).filter(has),
  };
}

const plural = (n: number, w: string) => `${n} ${n === 1 ? w : `${w}s`}`;
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const year = (iso: string) => Number(iso.slice(0, 4));
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

export async function dashboardFor(v: OrganizerView): Promise<Dashboard> {
  const c = v.chapter;
  const today = todayISO();
  const meetings = c.meetings;
  const past = meetings.filter((m) => !isUndated(m.date) && m.date < today);
  const upcoming = meetings.filter((m) => isUndated(m.date) || m.date >= today);
  const read = past.filter((m) => m.book_title);

  const [members, proposals, signups, rows] = await Promise.all([
    membersOf(c.id),
    openProposals(c.id),
    c.open_signup ? signupsFor(c.id) : Promise.resolve(null),
    loadRows(meetings.map((m) => m.id)),
  ]);

  const byMeeting = <T extends { meeting_id: string }>(xs: T[]) => {
    const map = new Map<string, T[]>();
    for (const x of xs) map.set(x.meeting_id, [...(map.get(x.meeting_id) ?? []), x]);
    return map;
  };
  const att = byMeeting(rows.attendance);
  // One rating per person: a member who rated on the record page and also reviewed counts once (rating-merge.ts).
  const rated = byMeeting<Rating>(mergeRatings(rows.ratings, rows.reviews, rows.attendance));
  const rsvps = byMeeting(rows.rsvps);

  // ---- Books ----
  const bookStat = (m: Meeting): BookStat => {
    const rs = rated.get(m.id) ?? [];
    const stars = rs.filter((r) => r.finished && r.stars).map((r) => r.stars!);
    const rating = m.club_rating ?? (stars.length >= 3 ? avg(stars) : null);
    return {
      number: m.number,
      title: m.book_title!,
      date: m.date,
      rating,
      rated: rs.length,
      finishRate: rs.length >= 3 ? rs.filter((r) => r.finished).length / rs.length : null,
    };
  };
  const books = read.map(bookStat);
  const withRating = books.filter((b) => b.rating != null);
  const recentRated = books.slice(-RECENT).filter((b) => b.rated > 0);
  const recentRs = recentRated.flatMap((b) => rated.get(past.find((m) => m.number === b.number)!.id) ?? []);

  const yearsMap = new Map<number, number>();
  for (const m of read) if (m.date_precision !== "none") yearsMap.set(year(m.date), (yearsMap.get(year(m.date)) ?? 0) + 1);
  const years = [...yearsMap.entries()].sort((a, b) => a[0] - b[0]).map(([y, n]) => ({ year: y, books: n }));

  // Genres: each book counts once, under the genre of its first category tag.
  const genreCount = new Map<string, number>();
  let tagged = 0;
  for (const m of read) {
    const t = tagsForTitle(m.book_title)[0];
    if (!t) continue;
    tagged++;
    genreCount.set(t.genre, (genreCount.get(t.genre) ?? 0) + 1);
  }
  // Mix targets by genre: a whole-genre target plus the targets of the category tags under it.
  const targets: Partial<Record<GenreCode, number>> = {};
  for (const [k, t] of Object.entries(v.mix?.targets ?? {})) {
    const g = (tagById(k)?.genre ?? k) as GenreCode;
    targets[g] = (targets[g] ?? 0) + t;
  }
  const genres = GENRES.filter((g) => genreCount.has(g.code) || targets[g.code])
    .map((g) => ({ code: g.code as GenreCode | "?", label: genreLabel(g.code), books: genreCount.get(g.code) ?? 0, target: targets[g.code] ?? null }))
    .sort((a, b) => b.books - a.books);

  // ---- Attendance ----
  const marked = past.filter((m) => (att.get(m.id)?.length ?? 0) > 0);
  const counts = marked.map((m) => att.get(m.id)!.length);
  const recentCounts = counts.slice(-RECENT);
  const prevCounts = counts.slice(-RECENT * 2, -RECENT);
  const chartMeetings = marked.slice(-CHART);
  const chart = chartMeetings.map((m, i) => {
    const window = chartMeetings.slice(Math.max(0, i - 5), i + 1).map((x) => att.get(x.id)!.length);
    return { number: m.number, date: m.date, title: m.book_title, count: att.get(m.id)!.length, avg: avg(window)! };
  });
  const bestM = chartMeetings.reduce<Meeting | null>((b, m) => (!b || att.get(m.id)!.length > att.get(b.id)!.length ? m : b), null);

  // ---- Members ----
  const recentMarked = marked.slice(-RECENT);
  const reviewsBy = new Map<string, number>();
  for (const r of rows.reviews) reviewsBy.set(r.person_id, (reviewsBy.get(r.person_id) ?? 0) + 1);
  const cameAt = (pid: string, m: Meeting) => (att.get(m.id) ?? []).some((a) => a.person_id === pid);
  const memberStats: MemberStat[] = members.map((p) => {
    let streak = 0;
    for (let i = marked.length - 1; i >= 0 && cameAt(p.id, marked[i]); i--) streak++;
    const last = [...marked].reverse().find((m) => cameAt(p.id, m));
    const joined = p.joined_at.slice(0, 10);
    const sinceJoin = marked.filter((m) => m.date >= joined);
    const missedRun = (() => {
      let n = 0;
      for (let i = sinceJoin.length - 1; i >= 0 && !cameAt(p.id, sinceJoin[i]); i--) n++;
      return n;
    })();
    return {
      id: p.id,
      name: p.name,
      role: p.role,
      came: recentMarked.filter((m) => cameAt(p.id, m)).length,
      streak,
      reviews: reviewsBy.get(p.id) ?? 0,
      lastCame: last?.date ?? null,
      quiet: missedRun >= QUIET_AFTER,
    };
  });
  memberStats.sort((a, b) => b.came - a.came || b.streak - a.streak || a.name.localeCompare(b.name));

  const sixMonthsAgo = addDays(today, -183);
  const activeIds = new Set<string>();
  for (const m of meetings) {
    if (isUndated(m.date) || m.date < sixMonthsAgo) continue;
    for (const a of att.get(m.id) ?? []) activeIds.add(a.person_id);
    for (const r of rsvps.get(m.id) ?? []) if (r.answer === "yes") activeIds.add(r.person_id);
  }
  for (const r of rows.reviews) {
    const m = meetings.find((x) => x.id === r.meeting_id);
    if (m && !isUndated(m.date) && m.date >= sixMonthsAgo) activeIds.add(r.person_id);
  }
  const memberIds = new Set(members.map((m) => m.id));

  // ---- Upcoming ----
  const sorted = [...upcoming].sort((a, b) => a.date.localeCompare(b.date) || a.number - b.number);
  const shown = sorted.slice(0, 4);
  const details = await detailsFor(shown.map((m) => m.id));
  const nextQuestions = shown[0] ? (await questionsFor(shown[0].id)).filter((q) => !q.hidden).length : 0;
  const upcomingOf = (m: Meeting, i: number): Upcoming => {
    const d = details[m.id];
    const rs = rsvps.get(m.id) ?? [];
    const answered = new Set(rs.map((r) => r.person_id));
    const none = members.filter((p) => !answered.has(p.id));
    const place = c.virtual ? (d.video_url ?? v.videoUrl ? "Virtual" : null) : d.place ?? c.place;
    const time = d.start_time ?? c.meeting_time;
    return {
      number: m.number,
      date: isUndated(m.date) ? null : m.date,
      title: m.book_title,
      author: m.book_author,
      cover: m.book_cover_url,
      time,
      place,
      host: members.find((p) => p.id === d.host_id)?.name ?? null,
      questions: i === 0 ? nextQuestions : 0,
      rsvp: {
        yes: rs.filter((r) => r.answer === "yes").length,
        maybe: rs.filter((r) => r.answer === "maybe").length,
        no: rs.filter((r) => r.answer === "no").length,
        none: none.length,
        noneNames: none.map((p) => p.name),
      },
      missing: [!m.book_title && "a book", isUndated(m.date) && "a date", !place && (c.virtual ? "a video link" : "a place"), !time && "a start time"].filter(
        Boolean,
      ) as string[],
    };
  };
  const ups = shown.map(upcomingOf);

  // ---- Picking ----
  const leading = [...proposals].sort((a, b) => b.voter_ids.length - a.voter_ids.length)[0];

  // ---- Growth ----
  const yearAgo = addDays(today, -365);
  const newcomers = members.filter((p) => p.joined_at.slice(0, 10) >= yearAgo && p.joined_at.slice(0, 10) < addDays(today, -1));
  const newcomerMeetings = (p: Member) => marked.filter((m) => m.date >= p.joined_at.slice(0, 10));
  const judged = newcomers.filter((p) => newcomerMeetings(p).length >= 2 && newcomerMeetings(p).some((m) => cameAt(p.id, m)));
  const cameBack = judged.filter((p) => newcomerMeetings(p).filter((m) => cameAt(p.id, m)).length >= 2).length;

  let signupStats: Dashboard["signups"] = null;
  if (signups) {
    const weeks: { week: string; count: number }[] = [];
    for (let i = 7; i >= 0; i--) {
      const start = addDays(today, -7 * (i + 1) + 1);
      const end = addDays(today, -7 * i);
      weeks.push({ week: start, count: signups.filter((s) => s.created_at.slice(0, 10) >= start && s.created_at.slice(0, 10) <= end).length });
    }
    signupStats = { total: signups.length, last30: signups.filter((s) => s.created_at.slice(0, 10) > addDays(today, -30)).length, weeks };
  }

  // ---- Getting started (new clubs) ----
  let starter: Starter | null = null;
  if (past.length < NEW_CLUB_MEETINGS) {
    const next = ups[0] ?? null;
    const dated = sorted.filter((m) => !isUndated(m.date));
    const firstPast = past[0];
    const others = members.filter((p) => p.role !== "organizer").length;
    const steps: Step[] = [
      { label: "Describe the club on its page", done: Boolean(c.about), href: "details", hint: "A line or two on who it's for and how meetings go." },
      { label: "Choose the first book", done: meetings.some((m) => m.book_title), href: "meetings", hint: "People say yes to a book more readily than to a club." },
      {
        label: c.virtual ? "Set a date and video link" : "Set a date and place",
        done: Boolean(next && next.date && next.place),
        href: "meetings",
        hint: "Members can't RSVP or add it to their calendar without them.",
      },
      { label: "Invite your first member", done: others > 0, href: "invite", hint: "Send the invite link to two or three friends directly." },
      { label: "Get to 3 members", done: members.length >= 3, href: "invite", hint: "Three is enough for a good conversation." },
      {
        label: "Mark who came to the first meeting",
        done: Boolean(firstPast && (att.get(firstPast.id)?.length ?? 0) > 0),
        href: "meetings",
        actionable: Boolean(firstPast),
        hint: firstPast ? "Open the meeting and tick who was there." : "After your first meeting, tick who was there.",
      },
      { label: "Plan two meetings ahead", done: dated.length >= 2, href: "meetings", hint: "Clubs that know the next date before they leave keep meeting." },
    ];

    const signs: Sign[] = [];
    if (next && members.length >= 2) {
      const answered = next.rsvp.yes + next.rsvp.maybe + next.rsvp.no;
      const share = answered / members.length;
      signs.push({
        label: "RSVPs for the next meeting",
        good: share >= 0.6,
        detail: `${answered} of ${members.length} members have answered.`,
        tip: share >= 0.6 ? null : "A personal text a week before works better than a group message.",
      });
    }
    if (marked.length >= 2) {
      const first = new Set(att.get(marked[0].id)!.map((a) => a.person_id));
      const back = att.get(marked[1].id)!.filter((a) => first.has(a.person_id)).length;
      const share = back / first.size;
      signs.push({
        label: "People coming back",
        good: share >= 0.6,
        detail: `${back} of ${first.size} people from the first meeting came to the second.`,
        tip: share >= 0.6 ? null : "Ask the ones who didn't return what would make it easier. Often it's the day or the book length.",
      });
      const firstN = counts[0];
      const lastN = counts[counts.length - 1];
      signs.push({
        label: "Attendance",
        good: lastN >= firstN,
        detail: `${firstN} came to the first meeting and ${lastN} to the most recent.`,
        tip: lastN >= firstN ? null : "Ask each regular to bring one friend to the next meeting.",
      });
    } else if (marked.length === 1) {
      signs.push({ label: "People coming back", good: null, detail: "Shows after attendance is marked for a second meeting.", tip: null });
    }
    if (next) {
      const days = next.date ? daysBetween(today, next.date) : null;
      const ok = Boolean(next.title);
      signs.push({
        label: "Book picked ahead",
        good: ok,
        detail: next.title ? `The next book is set${days != null ? `, ${plural(days, "day")} out` : ""}.` : "The next meeting doesn't have a book yet.",
        tip: ok ? null : "Members need about three weeks to read a book. Pick it at the end of the meeting before.",
      });
    }

    starter = {
      steps,
      signs,
      newest: [...members].sort((a, b) => b.joined_at.localeCompare(a.joined_at)).slice(0, 5).map((p) => ({ name: p.name, joined: p.joined_at.slice(0, 10) })),
      signupsLatest: (signups ?? [])
        .slice(-5)
        .reverse()
        .map((x) => ({ label: x.name ? x.name : x.email, at: x.created_at.slice(0, 10) })),
    };
  }

  // Every past meeting, newest first (was "Your first meetings", the first three only; Jordan, 11 Dec).
  const qCount = (id: string) => rows.questions.filter((x) => x.meeting_id === id && !x.hidden).length;
  const history: MeetingStat[] = past
    .filter((m) => !m.imported)
    .map((m) => {
      const rs = rated.get(m.id) ?? [];
      const stars = rs.filter((r) => r.finished && r.stars).map((r) => r.stars!);
      const came = att.get(m.id)?.length ?? 0;
      return {
        number: m.number,
        date: m.date,
        title: m.book_title,
        came: came || null,
        rated: rs.length,
        finished: rs.filter((r) => r.finished).length,
        stars: m.club_rating ?? (stars.length ? avg(stars) : null),
        questions: qCount(m.id),
      };
    })
    .reverse();

  return {
    starter,
    history,
    since: c.founded ?? past.find((m) => m.date_precision !== "none")?.date ?? null,
    booksRead: read.length,
    rating: { value: avg(withRating.map((b) => b.rating!)), books: withRating.length },
    finish: { rate: recentRs.length ? recentRs.filter((r) => r.finished).length / recentRs.length : null, meetings: recentRated.length },
    attendance: { avg: avg(recentCounts), prevAvg: prevCounts.length >= 3 ? avg(prevCounts) : null, marked: marked.length },
    active: { count: [...activeIds].filter((id) => memberIds.has(id)).length, of: members.length },
    next: ups[0] ?? null,
    later: ups.slice(1),
    undatedLater: Math.max(0, sorted.length - shown.length),
    chart,
    best: bestM ? { count: att.get(bestM.id)!.length, title: bestM.book_title, date: bestM.date } : null,
    years,
    genres,
    tagged,
    topTags: topTags([...read].reverse().map((m) => m.book_title), 5).map((t) => t.label),
    topRated: [...withRating].sort((a, b) => b.rating! - a.rating! || b.date.localeCompare(a.date)).slice(0, 3),
    leastFinished: books
      .filter((b) => b.finishRate != null && b.finishRate < 1)
      .sort((a, b) => a.finishRate! - b.finishRate!)
      .slice(0, 3),
    members: memberStats,
    picking: {
      mode: v.bookPicking,
      open: proposals.length,
      proposers: new Set(proposals.map((p) => p.by_id).filter(Boolean)).size,
      voters: new Set(proposals.flatMap((p) => p.voter_ids)).size,
      leading: leading && leading.voter_ids.length ? { title: leading.title, votes: leading.voter_ids.length } : null,
    },
    growth: { newThisYear: newcomers.length, total: members.length, cameBack: judged.length ? cameBack : null, newcomers: judged.length, firstIn: past.length === 0 && ups[0]?.date ? daysBetween(today, ups[0].date) : null },
    signups: signupStats,
  };
}
