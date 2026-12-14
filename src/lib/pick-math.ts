/**
 * Book picks by turns: the arithmetic, with no database, so it can be checked on its own
 * (scripts/check_pick_math.mjs) and shown to members exactly as it is used.
 *
 * Jordan, 12 Dec: neither the turn to propose nor the votes are equal. Each member counts by their attendance:
 *
 * - Each of the club's meetings in the last 12 months that has attendance marked is worth 1: half for coming, half
 *   for finishing the book (Jordan, 12 Dec). So a monthly club's year runs from 0/24 to 24/24. Counted from when the
 *   member joined (or their first meeting, for imported history). Finishing counts from the member's own review or
 *   the organizer's tick in Who came, even on a night they missed.
 * - New members count by their own attendance from the start (Jordan, 12 Dec: no club-average start). A member with
 *   no marked meeting since joining yet counts 0 until their first one.
 * - Votes are shown with each member's weight: with weighted votes, hiding them would be pointless (Jordan, 12 Dec).
 * - A club with no attendance marked yet: everyone counts 1.
 *
 * A vote: first choice adds the voter's weight to that book, last choice takes it away. Highest score wins.
 *
 * Who proposes next: by earned share, not a draw (proposerOrder). Each member's share of the picks matches their share
 * of the club's weight; the one furthest behind goes next, and must be at the meeting, else the next in line who is.
 * Nobody can override it. Jordan named the whole method "Weighted representation voting" (12 Dec).
 *
 * Length: "one-long" (David Evans's rule) lets one of the three run over the club's limit; "hard" allows none.
 */

export const WINDOW_DAYS = 365;
/** No floor: someone who came to 1 of 12 meetings counts 0.08 (Jordan, 12 Dec). */
export const MIN_WEIGHT = 0;
/** At most this many of the three books may run over the club's length limit. */
export const LONG_ALLOWED = 1;

export type PickMember = { id: string; name: string; joined_at: string };
export type PickMeeting = { id: string; date: string };
export type PickAttendance = { meeting_id: string; person_id: string };
/** Someone finished that meeting's book. */
export type PickFinished = { meeting_id: string; person_id: string };

/** "new": no marked meeting since they joined yet. "no-record": the club has no attendance marked. */
export type Basis = "attendance" | "new" | "no-record";
export type Weight = {
  person_id: string;
  name: string;
  /** Marked meetings in the window this member came to. */
  came: number;
  /** Of those meetings, the books this member finished. */
  finished: number;
  /** Marked meetings in the window that count for this member. */
  of: number;
  /** All meetings of this club they have come to, ever. */
  ever: number;
  weight: number;
  basis: Basis;
};

const round2 = (n: number) => Math.round(n * 100) / 100;

function minusDays(iso: string, days: number) {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}

export function attendanceWeights(
  members: PickMember[],
  meetings: PickMeeting[],
  attendance: PickAttendance[],
  today: string,
  finishedRows: PickFinished[] = [],
): { weights: Weight[]; marked: number } {
  const ids = new Set(meetings.map((m) => m.id));
  const att = attendance.filter((a) => ids.has(a.meeting_id));
  const markedIds = new Set(att.map((a) => a.meeting_id));
  const from = minusDays(today, WINDOW_DAYS);
  const window = meetings.filter((m) => markedIds.has(m.id) && m.date <= today && m.date >= from);
  const dateOf = new Map(meetings.map((m) => [m.id, m.date]));
  const cameTo = new Map<string, Set<string>>();
  for (const a of att) {
    if (!cameTo.has(a.person_id)) cameTo.set(a.person_id, new Set());
    cameTo.get(a.person_id)!.add(a.meeting_id);
  }
  if (!window.length)
    return {
      weights: members.map((m) => ({ person_id: m.id, name: m.name, came: 0, finished: 0, of: 0, ever: cameTo.get(m.id)?.size ?? 0, weight: 1, basis: "no-record" as const })),
      marked: 0,
    };
  const done = new Set(finishedRows.map((f) => `${f.meeting_id} ${f.person_id}`));
  const rows = members.map((m) => {
    const mine = cameTo.get(m.id) ?? new Set<string>();
    const firstCame = [...mine].map((id) => dateOf.get(id)!).sort()[0];
    const joined = m.joined_at.slice(0, 10);
    const start = firstCame && firstCame < joined ? firstCame : joined;
    const counted = window.filter((x) => x.date >= start);
    const came = counted.filter((x) => mine.has(x.id)).length;
    const finished = counted.filter((x) => done.has(`${x.id} ${m.id}`)).length;
    const share = counted.length ? (came + finished) / (2 * counted.length) : 0;
    return { person_id: m.id, name: m.name, came, finished, of: counted.length, ever: mine.size, share };
  });
  const weights = rows.map(({ share, ...r }) =>
    r.of === 0 ? { ...r, weight: MIN_WEIGHT, basis: "new" as const } : { ...r, weight: round2(Math.max(MIN_WEIGHT, share)), basis: "attendance" as const },
  );
  return { weights, marked: window.length };
}

export type PastRound = { proposer_id: string | null; status: string; created_at: string };
export type InLine = {
  person_id: string;
  name: string;
  /** Their weight as a share of everyone's: the share of picks they have earned. */
  earned: number;
  /** Picks they have proposed so far. */
  had: number;
  /** How many picks behind their earned share they are, counting the next one (earned x (picks + 1) - had). */
  owed: number;
  /** Proposed the last pick, so waits this one out. */
  sitsOut: boolean;
};

/** A number in [0, 1) from a string, the same every time: a fair coin for ties that anyone can check later. */
function coin(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
}

/**
 * Who proposes next, in order (Jordan, 12 Dec): each member earns a share of the picks equal to their share of the
 * club's total weight, and the member furthest behind their earned share goes next. Whoever proposed the last pick
 * goes to the back. Ties are broken at random, by a coin seeded with the club and the number of picks so far, so
 * the order is the same all day and can be shown ahead of the meeting; who proposed is kept with each pick, so the
 * tie counts in every later turn. If the first in line isn't at the meeting, the next one present proposes.
 */
export function proposerOrder(weights: Weight[], rounds: PastRound[], seed: string): InLine[] {
  const done = rounds.filter((r) => r.status !== "cancelled").sort((a, b) => b.created_at.localeCompare(a.created_at));
  const last = done[0]?.proposer_id ?? null;
  const total = weights.reduce((s, w) => s + w.weight, 0);
  const n = done.length + 1;
  const tie = (id: string) => coin(`${seed}:${done.length}:${id}`);
  return weights
    .map((w) => {
      const earned = total > 0 ? w.weight / total : 1 / Math.max(1, weights.length);
      const had = done.filter((r) => r.proposer_id === w.person_id).length;
      return { person_id: w.person_id, name: w.name, earned, had, owed: Math.round((earned * n - had) * 1e6) / 1e6, sitsOut: w.person_id === last && weights.length > 1 };
    })
    .sort((a, b) => Number(a.sitsOut) - Number(b.sitsOut) || b.owed - a.owed || tie(a.person_id) - tie(b.person_id));
}

/** The first in line who is here (`present`; null when nobody is marked), skipping anyone who has earned nothing. */
export function nextProposer(order: InLine[], present: Set<string> | null): InLine | null {
  const can = order.filter((o) => o.earned > 0 && (!present || present.has(o.person_id)));
  return can[0] ?? null;
}

export type Vote = { first_id: string; last_id: string; weight: number };
export type Total = { id: string; score: number; firsts: number; lasts: number };

/** Every book's score, highest first, and the books tied at the top (one book when there is a clear winner). */
export function tally(optionIds: string[], votes: Vote[]): { totals: Total[]; top: string[] } {
  const totals = optionIds.map((id) => {
    const firsts = votes.filter((v) => v.first_id === id);
    const lasts = votes.filter((v) => v.last_id === id);
    const score = firsts.reduce((s, v) => s + Number(v.weight), 0) - lasts.reduce((s, v) => s + Number(v.weight), 0);
    return { id, score: round2(score), firsts: firsts.length, lasts: lasts.length };
  });
  totals.sort((a, b) => b.score - a.score);
  const best = totals[0]?.score;
  return { totals, top: totals.filter((t) => Math.abs(t.score - best) < 0.005).map((t) => t.id) };
}

export type Measure = "pages" | "hours";
/** "one-long": at most one of the three over the limit (David Evans's rule). "hard": none over it. */
export type LengthRule = "one-long" | "hard";
export type Length = { pages?: number | null; hours?: number | null };

/** Whether three books keep to the club's length limit (see LengthRule), with every length known. */
export function lengthCheck(books: Length[], measure: Measure, limit: number | null, rule: LengthRule = "one-long"): { ok: boolean; over: number; unknown: number; message: string } {
  if (limit == null) return { ok: true, over: 0, unknown: 0, message: "" };
  const v = books.map((b) => (measure === "pages" ? b.pages : b.hours) ?? null);
  const unknown = v.filter((x) => x == null || !(x > 0)).length;
  const over = v.filter((x) => x != null && x > limit).length;
  const unit = measure === "pages" ? `${limit} pages` : `${limit} hours of audiobook`;
  if (unknown) return { ok: false, over, unknown, message: `Add the ${measure === "pages" ? "page count" : "listening time"} for every book.` };
  const allowed = rule === "hard" ? 0 : LONG_ALLOWED;
  if (over > allowed)
    return {
      ok: false,
      over,
      unknown,
      message: allowed ? `Only one book may be longer than ${unit}. ${over} are.` : `Every book needs to be ${unit} or shorter. ${over === 1 ? "One isn't." : `${over} aren't.`}`,
    };
  return { ok: true, over, unknown, message: "" };
}

export function lengthLabel(b: Length, measure: Measure) {
  if (measure === "pages") return b.pages ? `${b.pages} pages` : null;
  if (!b.hours) return null;
  const h = Math.floor(b.hours);
  const m = Math.round((b.hours - h) * 60);
  return m ? `${h} hr ${m} min listening` : `${h} hr listening`;
}

// ---------- Spin the wheel ----------
//
// David Evans's family book club (running since 2000), built in by Jordan on 14 Dec: only members at the meeting who
// haven't picked yet this time around go on the wheel; whoever it lands on chooses the next book. Once every member
// has had a turn, everyone goes back on. If everyone at the meeting has already had a turn while some who stayed home
// haven't, the wheel would be empty, so a new time around starts with everyone who is there.

export type WheelPick = { proposer_id: string | null; status: string; created_at: string };

/**
 * Who has picked since everyone last went back on the wheel, from the club's wheel picks (any order) and its members
 * now. `turn` counts the times around, from 1. A pick by someone who had already picked means a new time around
 * started then (the empty-wheel case above).
 */
export function wheelCycle(memberIds: string[], picks: WheelPick[]): { had: string[]; turn: number } {
  const members = new Set(memberIds);
  const done = picks.filter((p) => p.status !== "cancelled" && p.proposer_id).sort((a, b) => a.created_at.localeCompare(b.created_at));
  let had = new Set<string>();
  let turn = 1;
  for (const p of done) {
    if (had.has(p.proposer_id!)) {
      had = new Set();
      turn++;
    }
    had.add(p.proposer_id!);
    if (members.size && [...members].every((id) => had.has(id))) {
      had = new Set();
      turn++;
    }
  }
  return { had: [...had].filter((id) => members.has(id)), turn };
}

/**
 * Who goes on the wheel: the members here (`present`) who haven't picked this time around. When all of them have,
 * everyone here goes back on and a new time around starts (`fresh`).
 */
export function wheelEntrants(present: string[], had: string[]): { on: string[]; fresh: boolean } {
  const done = new Set(had);
  const on = present.filter((id) => !done.has(id));
  if (on.length || !present.length) return { on, fresh: false };
  return { on: [...present], fresh: true };
}
