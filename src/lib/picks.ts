import "server-only";
import { randomUUID } from "crypto";
import { after } from "next/server";
import { autoAnnounce } from "./club-email";
import { loadLocal, mutate, serviceClient, saveMeeting, type PickRules } from "./db";
import { UNDATED, todayISO } from "./dates";
import { parseTime } from "./clubs";
import { zonedInstant } from "./where";
import { SITE } from "./site";
import { setProposalStatus, type Member } from "./members";
import type { ChapterWithMeetings } from "./types";
import { attendanceWeights, nextProposer, proposerOrder, tally, wheelCycle, wheelEntrants, type InLine, type Weight } from "./pick-math";

/**
 * Book picks by turns (migration 0045): one member proposes three books, everyone votes for a first and a last
 * choice, votes count by attendance, and the winner becomes the club's next book. The arithmetic is in
 * pick-math.ts; this file reads and writes rounds, options and votes. Server only, members only.
 *
 * Voting closes 6 hours after the next meeting starts (Jordan, 12 Dec: late discussions shouldn't be cut off at
 * midnight), or after the club's pick_days when no dated meeting is coming. Whoever opens the club page or the pick
 * page next settles it (settle()), so no scheduled job is needed.
 */

export type RoundStatus = "proposing" | "voting" | "tied" | "closed" | "cancelled";
export type RoundRow = {
  id: string;
  chapter_id: string;
  /** "wheel" (0051): drawn from who came and hasn't picked this time around, and they choose one book. */
  method?: "turns" | "wheel" | null;
  proposer_id: string | null;
  /** The line when the pick started, kept so members can see how the proposer was chosen. (Before 12 Dec: draw chances.) */
  odds: { person_id: string; name: string; earned?: number; had?: number; owed?: number; chance?: number }[] | null;
  status: RoundStatus;
  voting_ends: string | null;
  closes_at_meeting: number | null;
  winner_id: string | null;
  meeting_number: number | null;
  created_at: string;
  closed_at: string | null;
};
export type OptionRow = {
  id: string;
  round_id: string;
  position: number;
  title: string;
  author: string | null;
  cover_url: string | null;
  note: string | null;
  pages: number | null;
  hours: number | null;
  proposal_id: string | null;
};
export type VoteRow = { round_id: string; person_id: string; first_id: string; last_id: string; weight: number; updated_at: string };
export type Round = RoundRow & { options: OptionRow[]; votes: VoteRow[] };

const OPEN: RoundStatus[] = ["proposing", "voting", "tied"];
export const isOpen = (r: Pick<RoundRow, "status">) => OPEN.includes(r.status);
export const isWheel = (r: Pick<RoundRow, "method">) => r.method === "wheel";

function must<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

// ---------- Reading ----------

/** This club's picks, newest first, with their books and votes. Empty before migration 0045 has run. */
export async function roundsOf(chapterId: string, limit = 20): Promise<Round[]> {
  const db = serviceClient();
  if (db) {
    const { data, error } = await db
      .from("pick_rounds")
      .select("*, pick_options(*), pick_votes(*)")
      .eq("chapter_id", chapterId)
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) {
      console.error("pick_rounds", error.message);
      return [];
    }
    return (data as (RoundRow & { pick_options: OptionRow[]; pick_votes: VoteRow[] })[]).map(({ pick_options, pick_votes, ...r }) => ({
      ...r,
      options: [...pick_options].sort((a, b) => a.position - b.position).map((o) => ({ ...o, hours: o.hours == null ? null : Number(o.hours) })),
      votes: pick_votes.map((v) => ({ ...v, weight: Number(v.weight) })),
    }));
  }
  const l = await loadLocal();
  return (l.pick_rounds ?? [])
    .filter((r) => r.chapter_id === chapterId)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, limit)
    .map((r) => ({
      ...r,
      options: (l.pick_options ?? []).filter((o) => o.round_id === r.id).sort((a, b) => a.position - b.position),
      votes: (l.pick_votes ?? []).filter((v) => v.round_id === r.id),
    }));
}

type Pair = { meeting_id: string; person_id: string };
export type Participation = { attendance: Pair[]; finished: Pair[] };

/**
 * Who came to which of these meetings, and who finished each book: the organizer's tick in Who came (0047) or the
 * member's own review saying they finished. Half each of a member's vote weight (Jordan, 12 Dec).
 */
export async function attendanceOf(meetingIds: string[]): Promise<Participation> {
  if (!meetingIds.length) return { attendance: [], finished: [] };
  const db = serviceClient();
  if (db) {
    const parts: string[][] = [];
    for (let i = 0; i < meetingIds.length; i += 100) parts.push(meetingIds.slice(i, i + 100));
    const got = await Promise.all(
      parts.map(async (p) => {
        const [att, rev] = await Promise.all([
          db.from("attendance").select("meeting_id, person_id, finished").in("meeting_id", p),
          db.from("member_reviews").select("meeting_id, person_id").eq("finished", true).in("meeting_id", p),
        ]);
        // Before migration 0047 there is no finished column: attendance alone.
        const rows = att.error
          ? (must(await db.from("attendance").select("meeting_id, person_id").in("meeting_id", p)) as Pair[]).map((r) => ({ ...r, finished: false }))
          : (att.data as (Pair & { finished: boolean | null })[]);
        return { rows, rev: (rev.data ?? []) as Pair[] };
      }),
    );
    const rows = got.flatMap((g) => g.rows);
    return {
      attendance: rows.map(({ meeting_id, person_id }) => ({ meeting_id, person_id })),
      finished: [...rows.filter((r) => r.finished).map(({ meeting_id, person_id }) => ({ meeting_id, person_id })), ...got.flatMap((g) => g.rev)],
    };
  }
  const ids = new Set(meetingIds);
  const l = await loadLocal();
  const att = (l.attendance ?? []).filter((a) => ids.has(a.meeting_id));
  return {
    attendance: att.map(({ meeting_id, person_id }) => ({ meeting_id, person_id })),
    finished: [
      ...att.filter((a) => a.finished).map(({ meeting_id, person_id }) => ({ meeting_id, person_id })),
      ...(l.member_reviews ?? []).filter((r) => ids.has(r.meeting_id) && r.finished).map(({ meeting_id, person_id }) => ({ meeting_id, person_id })),
    ],
  };
}

export type PickState = {
  rounds: Round[];
  current: Round | null;
  weights: Weight[];
  marked: number;
  /** Who proposes next, in order (proposerOrder). */
  order: InLine[];
  /** The first in line who came to the latest meeting: the one who proposes if a pick starts now. */
  up: InLine | null;
  /** The meeting the proposer must have come to, or null when the club marks no attendance. */
  drawFrom: { number: number; came: number } | null;
  /** The latest meeting has no attendance marked yet (and the club does mark it): mark it before drawing. */
  markFirst: number | null;
  /** Spin the wheel: who goes on it now, and who has already picked this time around. */
  wheel: Wheel;
};

export type Wheel = {
  /** Members who came to the latest meeting and haven't picked this time around. */
  on: { id: string; name: string }[];
  /** Everyone here has picked already, so they all go back on: a new time around. */
  fresh: boolean;
  /** Members who have picked this time around, in order. */
  had: { id: string; name: string }[];
  /** Members who haven't picked yet this time around, here or not. */
  waiting: { id: string; name: string }[];
  /** The meeting the wheel is filled from: the latest one held, with attendance marked. */
  from: number | null;
};

/** Who goes on the wheel: members at the latest meeting who haven't picked since everyone last went back on. */
export function wheelOf(members: Member[], rounds: Round[], present: Set<string>, from: number | null): Wheel {
  const name = new Map(members.map((m) => [m.id, m.name]));
  const picks = rounds.filter((r) => isWheel(r) && !isOpen(r));
  const { had } = wheelCycle(
    members.map((m) => m.id),
    picks,
  );
  const here = members.filter((m) => present.has(m.id)).map((m) => m.id);
  const { on, fresh } = wheelEntrants(here, had);
  const done = new Set(had);
  const named = (id: string) => ({ id, name: name.get(id) ?? "A member" });
  return { on: on.map(named), fresh, had: had.map(named), waiting: members.filter((m) => !done.has(m.id)).map((m) => named(m.id)), from };
}

/** Everything the pick page needs, worked out from rows already fetched, after settling a round whose time is up. */
export async function pickState(c: ChapterWithMeetings, members: Member[], rounds: Round[], participation: Participation): Promise<PickState> {
  const attendance = participation.attendance;
  const today = todayISO();
  const { weights, marked } = attendanceWeights(
    members.map((m) => ({ id: m.id, name: m.name, joined_at: m.joined_at })),
    c.meetings.map((m) => ({ id: m.id, date: m.date })),
    attendance,
    today,
    participation.finished,
  );
  let current = rounds.find(isOpen) ?? null;
  if (current) {
    const settled = await settle(c, current);
    if (settled) {
      rounds = rounds.map((r) => (r.id === settled.id ? settled : r));
      current = isOpen(settled) ? settled : null;
    }
  }
  // The proposer must be at the club that day: the first in line who came to the latest meeting held.
  const held = c.meetings.filter((m) => m.date <= today);
  const latest = held[held.length - 1];
  const came = latest ? new Set(attendance.filter((a) => a.meeting_id === latest.id).map((a) => a.person_id)) : new Set<string>();
  const memberIds = new Set(members.map((m) => m.id));
  const present = new Set([...came].filter((id) => memberIds.has(id)));
  const drawFrom = marked && latest && present.size ? { number: latest.number, came: present.size } : null;
  const markFirst = marked && latest && !present.size ? latest.number : null;
  const order = proposerOrder(weights, rounds.filter((r) => !isOpen(r) && !isWheel(r)), c.id);
  const up = nextProposer(order, drawFrom ? present : null);
  const wheel = wheelOf(members, rounds, present, drawFrom?.number ?? null);
  return { rounds, current, weights, marked, order, up, drawFrom, markFirst, wheel };
}

// ---------- Writing ----------

async function patchRound(id: string, patch: Partial<RoundRow>) {
  const db = serviceClient();
  if (db) {
    must(await db.from("pick_rounds").update(patch).eq("id", id));
    return;
  }
  await mutate((l) => {
    const r = (l.pick_rounds ?? []).find((x) => x.id === id);
    if (r) Object.assign(r, patch);
  });
}

/** Starts a pick with `proposer` (the first in line who is here), keeping the whole line with it. */
export async function startRound(chapterId: string, order: InLine[], proposer: string): Promise<"open" | RoundRow> {
  return insertRound({
    chapter_id: chapterId,
    proposer_id: proposer,
    odds: order.map((o) => ({ person_id: o.person_id, name: o.name, earned: Math.round(o.earned * 1000) / 1000, had: o.had, owed: Math.round(o.owed * 100) / 100 })),
  });
}

/** Spins the wheel: whoever it lands on (`picker`, drawn by the caller) chooses the next book. Keeps who was on it. */
export async function startWheel(chapterId: string, on: { id: string; name: string }[], picker: string): Promise<"open" | RoundRow> {
  return insertRound({ chapter_id: chapterId, method: "wheel", proposer_id: picker, odds: on.map((o) => ({ person_id: o.id, name: o.name })) });
}

async function insertRound(start: Pick<RoundRow, "chapter_id" | "proposer_id" | "odds"> & { method?: "wheel" }): Promise<"open" | RoundRow> {
  const chapterId = start.chapter_id;
  const row: RoundRow = {
    id: randomUUID(),
    ...start,
    status: "proposing",
    voting_ends: null,
    closes_at_meeting: null,
    winner_id: null,
    meeting_number: null,
    created_at: new Date().toISOString(),
    closed_at: null,
  };
  const db = serviceClient();
  if (db) {
    // A turns pick leaves method out, so it saves before migration 0051 has run too.
    const { error } = await db.from("pick_rounds").insert(row);
    if (error) {
      if (/pick_rounds_one_open|duplicate/i.test(error.message)) return "open";
      throw new Error(error.message);
    }
    return row;
  }
  const r = await mutate((l) => {
    if ((l.pick_rounds ?? []).some((x) => x.chapter_id === chapterId && isOpen(x))) return "open";
    (l.pick_rounds ??= []).push(row);
  });
  return r === "open" ? "open" : row;
}

export async function cancelRound(roundId: string) {
  await patchRound(roundId, { status: "cancelled", closed_at: new Date().toISOString() });
}

export type NewOption = Omit<OptionRow, "id" | "round_id">;

/**
 * When voting closes: 6 hours after the next dated meeting starts (6 PM when it has no start time, so midnight), in
 * the club's time zone; with no dated meeting coming, `days` days from now. The proposer is drawn at a meeting, so
 * voting closes at the first meeting after the day of the draw (`drawn`, YYYY-MM-DD), never the same evening.
 */
export function votingCloses(c: ChapterWithMeetings, startTimes: Record<string, string | null>, days: number, drawn: string): { ends: string; meeting: number | null } {
  const now = Date.now();
  for (const m of c.meetings) {
    if (m.date === UNDATED || (m.date_precision && m.date_precision !== "day") || m.date < todayISO() || m.date <= drawn) continue;
    const start = parseTime(startTimes[m.id] ?? c.meeting_time) ?? "18:00";
    const at = zonedInstant(m.date, start, c.time_zone || SITE.timeZone).getTime() + 6 * 3_600_000;
    if (at > now) return { ends: new Date(at).toISOString(), meeting: m.number };
  }
  return { ends: new Date(now + days * 86_400_000).toISOString(), meeting: null };
}

/** The proposer's three books: saves them and opens voting until `ends`. */
export async function openVoting(roundId: string, options: NewOption[], ends: string, meeting: number | null) {
  const rows: OptionRow[] = options.map((o) => ({ ...o, id: randomUUID(), round_id: roundId }));
  const db = serviceClient();
  if (db) {
    must(await db.from("pick_options").delete().eq("round_id", roundId));
    must(await db.from("pick_options").insert(rows));
    must(await db.from("pick_rounds").update({ status: "voting", voting_ends: ends, closes_at_meeting: meeting }).eq("id", roundId).eq("status", "proposing"));
    return;
  }
  await mutate((l) => {
    l.pick_options = (l.pick_options ?? []).filter((o) => o.round_id !== roundId).concat(rows);
    const r = (l.pick_rounds ?? []).find((x) => x.id === roundId);
    if (r && r.status === "proposing") Object.assign(r, { status: "voting", voting_ends: ends, closes_at_meeting: meeting });
  });
}

/** The wheel's pick: their one book, which becomes the club's next book straight away. */
export async function chooseBook(c: ChapterWithMeetings, r: Round, book: NewOption): Promise<Round> {
  const row: OptionRow = { ...book, position: 1, id: randomUUID(), round_id: r.id };
  const db = serviceClient();
  if (db) {
    must(await db.from("pick_options").delete().eq("round_id", r.id));
    must(await db.from("pick_options").insert(row));
  } else {
    await mutate((l) => {
      l.pick_options = (l.pick_options ?? []).filter((o) => o.round_id !== r.id).concat([row]);
    });
  }
  return finish(c, { ...r, options: [row] }, row.id);
}

export async function castVote(v: Omit<VoteRow, "updated_at">) {
  const row = { ...v, updated_at: new Date().toISOString() };
  const db = serviceClient();
  if (db) {
    must(await db.from("pick_votes").upsert(row, { onConflict: "round_id,person_id" }));
    return;
  }
  await mutate((l) => {
    l.pick_votes = (l.pick_votes ?? []).filter((x) => !(x.round_id === v.round_id && x.person_id === v.person_id));
    l.pick_votes.push(row);
  });
}

/**
 * Closes a round whose voting time is up. A clear winner becomes the next book; a tie waits for the proposer.
 * Returns the round as it is now, or null when nothing changed.
 */
export async function settle(c: ChapterWithMeetings, r: Round): Promise<Round | null> {
  if (r.status !== "voting" || r.voting_ends == null || r.voting_ends > new Date().toISOString()) return null;
  const { top } = tally(
    r.options.map((o) => o.id),
    r.votes,
  );
  if (top.length > 1) {
    await patchRound(r.id, { status: "tied" });
    return { ...r, status: "tied" };
  }
  return finish(c, r, top[0]);
}

/** The winner becomes the club's next book: on the next meeting without a book, or a new meeting with no date yet. */
export async function finish(c: ChapterWithMeetings, r: Round, winnerId: string): Promise<Round> {
  const o = r.options.find((x) => x.id === winnerId)!;
  const today = todayISO();
  const ms = c.meetings;
  const open = ms.find((m) => m.date >= today && !m.book_title);
  const last = ms[ms.length - 1];
  let number: number | null = null;
  if (open) {
    await saveMeeting(c.id, { number: open.number, date: open.date, book_title: o.title, book_author: o.author, book_cover_url: o.cover_url });
    number = open.number;
  } else if (!last || last.date !== UNDATED) {
    number = (last?.number ?? 0) + 1;
    await saveMeeting(c.id, { number, date: UNDATED, book_title: o.title, book_author: o.author, book_cover_url: o.cover_url });
  }
  if (o.proposal_id) await setProposalStatus(o.proposal_id, "picked");
  const patch = { status: "closed" as const, winner_id: winnerId, meeting_number: number, closed_at: new Date().toISOString() };
  await patchRound(r.id, patch);
  if (number != null) after(() => autoAnnounce(c.slug).then(() => undefined, (e) => console.error("autoAnnounce", e)));
  return { ...r, ...patch };
}

export type { PickRules };

/**
 * Who proposes the options next, and the runner-up if they can't come (Jordan, 12 Dec: show it on the meeting).
 * Reads only: no round is settled here. Null when a pick is already under way or nobody has earned a turn.
 */
export function lineup(c: ChapterWithMeetings, members: Member[], rounds: Round[], participation: Participation): { up: InLine; runnerUp: InLine | null } | null {
  if (rounds.some(isOpen)) return null;
  const { weights } = attendanceWeights(
    members.map((m) => ({ id: m.id, name: m.name, joined_at: m.joined_at })),
    c.meetings.map((m) => ({ id: m.id, date: m.date })),
    participation.attendance,
    todayISO(),
    participation.finished,
  );
  const order = proposerOrder(weights, rounds.filter((r) => !isWheel(r)), c.id).filter((o) => o.earned > 0);
  return order[0] ? { up: order[0], runnerUp: order[1] ?? null } : null;
}
