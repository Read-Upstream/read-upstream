import "server-only";
import booksData from "@/data/books.json";
import genresData from "@/data/book-genres.json";
import { GENRES, type GenreCode, type Mix } from "./genres";
import { mixLabel, tagsForId, tagsForTitle } from "./tags";
import { todayISO } from "./dates";
import { bookById, bookHref, coverFor, isKidsBook, readWithKids } from "./books";
import { isKidsClub } from "./clubs";
import { isForYoungChildren } from "./age-fit";
import tagsData from "@/data/book-tags.json";
import type { ChapterWithMeetings } from "./types";

/**
 * "Switch it up" picks: catalog books chosen for what would diversify a club's reading most,
 * given its target mix. Six for organizer tools; up to 20 for the club page's book row.
 * The same picks until the club next meets; new ones after each meeting (Jordan, 10 Dec: not
 * every Monday, since the club only changes what it has read when it meets).
 *
 * Members' own ideas come first (Jordan, 12 Dec): books the club's members proposed in the past fill each kind's
 * slots before anything from the site's book lists, as long as they meet the same test (a kind the club is short of,
 * right for the club's age group, not read yet). Only proposals that match a book in the catalog can be placed.
 */

type Book = { id: number; t: string; a: string; y: number | null; c?: number; l?: string[]; k?: boolean };
export type Pick = {
  id: number;
  title: string;
  author: string;
  year: number | null;
  genre: string;
  reason: string;
  cover: string | null;
  href: string | null;
  /** Who in the club proposed it before, when it came from members' past proposals. */
  proposedBy?: string[];
};
/** A book a member proposed before (lib/members `pastProposals`). */
export type ProposedBefore = { title: string; by: string | null };
/** How many of the club's recent books fall under each mix key (a category tag or a whole genre). */
export type MixReport = { window: number; counts: Record<string, number>; unknown: number };

const BOOKS = (booksData as { books: Book[] }).books;
const GENRE = genresData as Record<string, GenreCode>;
const TAG_IDS = tagsData as Record<string, string[]>;
const youngKids = (b: Book) => isForYoungChildren({ k: b.k, l: b.l ?? [], tags: TAG_IDS[String(b.id)] ?? [] });
const WINDOW = 12;
const COUNT = 6;

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/\(.*?\)/g, "")
    .replace(/^(the|a|an)\s+/, "")
    .replace(/[^a-z0-9]+/g, "");
const BY_TITLE = new Map<string, Book>();
for (const b of BOOKS) if (!BY_TITLE.has(norm(b.t))) BY_TITLE.set(norm(b.t), b);

const era = (y: number | null) => (y == null ? "old" : y < 1900 ? "old" : y < 1980 ? "mid" : "new");

/** Which round of picks a club is on: one per meeting held so far, used as the seed. */
export function picksRound(c: ChapterWithMeetings, today = todayISO()) {
  const held = c.meetings.filter((m) => m.date < today);
  return held.length ? `after-${held[held.length - 1].number}` : "start";
}

function seeded(seed: string) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

/** The mix keys a book counts toward: each of its category tags, and the genre each sits under. */
function keysOf(tagIds: string[], genres: string[]) {
  return new Set([...tagIds, ...genres]);
}
function keysForTitle(title: string): Set<string> | null {
  const tags = tagsForTitle(title);
  const b = BY_TITLE.get(norm(title));
  const g = b ? GENRE[String(b.id)] : undefined;
  if (!tags.length && !g) return null;
  return keysOf(tags.map((t) => t.id), [...tags.map((t) => t.genre), ...(g ? [g] : [])]);
}
function keysForBook(b: Book) {
  const tags = tagsForId(b.id);
  const g = GENRE[String(b.id)];
  return keysOf(tags.map((t) => t.id), [...tags.map((t) => t.genre), ...(g ? [g] : [])]);
}

/** What the club's recent reading looks like, by every tag and genre it touches. */
export function mixReport(c: ChapterWithMeetings, today = todayISO()): MixReport & { eras: Record<string, number> } {
  const past = c.meetings.filter((m) => m.date < today && m.book_title).slice(-WINDOW);
  const counts: Record<string, number> = {};
  const eras: Record<string, number> = { old: 0, mid: 0, new: 0 };
  let unknown = 0;
  for (const m of past) {
    const keys = keysForTitle(m.book_title!);
    if (!keys) {
      unknown++;
      continue;
    }
    for (const k of keys) counts[k] = (counts[k] ?? 0) + 1;
    const b = BY_TITLE.get(norm(m.book_title!));
    eras[era(b?.y ?? null)]++;
  }
  return { window: past.length - unknown, counts, unknown, eras };
}

export function switchUpPicks(
  c: ChapterWithMeetings,
  mix: Mix,
  exclude: string[] = [],
  round = picksRound(c),
  count = COUNT,
  proposed: ProposedBefore[] = [],
): Pick[] {
  const targets = Object.entries(mix.targets);
  if (!targets.length) return [];
  const rep = mixReport(c);
  const n = rep.window;
  // How far below target each kind is; if the club is right on target, follow the targets.
  let weights = targets.map(([g, t]) => [g, Math.max(0, t / 100 - (n ? (rep.counts[g] ?? 0) / n : 0))] as const);
  if (weights.every(([, w]) => w === 0)) weights = targets.map(([g, t]) => [g, t / 100] as const);
  const total = weights.reduce((s, [, w]) => s + w, 0);
  // Largest-remainder split of the slots.
  const raw = weights.map(([g, w]) => ({ g, exact: (w / total) * count }));
  const slots = new Map(raw.map((r) => [r.g, Math.floor(r.exact)]));
  let left = count - [...slots.values()].reduce((a, b) => a + b, 0);
  for (const r of [...raw].sort((a, b) => (b.exact % 1) - (a.exact % 1))) {
    if (left <= 0) break;
    slots.set(r.g, (slots.get(r.g) ?? 0) + 1);
    left--;
  }

  const seen = new Set([...c.meetings.map((m) => m.book_title ?? ""), ...exclude].filter(Boolean).map(norm));
  const rand = seeded(`${c.id}:${round}`);
  const eraOrder = (["old", "mid", "new"] as const).slice().sort((a, b) => rep.eras[a] - rep.eras[b]);
  // Grown-ups' clubs never get picture books or early readers (see age-fit.ts for why the list test
  // alone let "Where the Wild Things Are" through to a dads' club); kids' clubs get books to read with kids.
  const kidsClub = isKidsClub(c.audience);
  const fitsAudience = (b: Book) => {
    if (!kidsClub && youngKids(b)) return false;
    const full = bookById(b.id);
    if (!full) return !kidsClub;
    return kidsClub ? readWithKids(full) : !isKidsBook(full);
  };
  // Members' past proposals, one entry per catalog book, with everyone who proposed it.
  const fromMembers = new Map<number, { b: Book; by: string[]; n: number }>();
  for (const [i, p] of proposed.entries()) {
    const b = BY_TITLE.get(norm(p.title));
    if (!b) continue;
    const e = fromMembers.get(b.id) ?? { b, by: [], n: i };
    if (p.by && !e.by.includes(p.by)) e.by.push(p.by);
    fromMembers.set(b.id, e);
  }
  const picks: Pick[] = [];
  const pick = (b: Book, g: string, by?: string[]) => {
    seen.add(norm(b.t));
    const full = bookById(b.id);
    const t = mix.targets[g] ?? 0;
    const have = rep.counts[g] ?? 0;
    const label = mixLabel(g);
    const why = n ? `${label}: ${have} of your last ${n}, target ${t}%` : `${label}: target ${t}%`;
    picks.push({
      cover: full ? coverFor(full) : null,
      href: full ? bookHref(full) : null,
      id: b.id,
      title: b.t,
      author: b.a,
      year: b.y,
      genre: label,
      reason: by ? `Proposed before${by.length ? ` by ${by.join(", ")}` : ""} · ${why}` : why,
      ...(by ? { proposedBy: by } : {}),
    });
  };
  for (const [g, k] of slots) {
    if (!k) continue;
    // Members' ideas first: the most often proposed, then the most recent.
    const mine = [...fromMembers.values()]
      .filter((e) => keysForBook(e.b).has(g) && !seen.has(norm(e.b.t)) && fitsAudience(e.b))
      .sort((a, b) => b.by.length - a.by.length || a.n - b.n)
      .slice(0, k);
    for (const e of mine) pick(e.b, g, e.by);
    if (mine.length >= k) continue;
    const pool = BOOKS.filter((b) => keysForBook(b).has(g) && !seen.has(norm(b.t)) && fitsAudience(b))
      // The most widely recommended first: how many book lists a book is on.
      .sort((a, b) => (b.l?.length ?? 0) - (a.l?.length ?? 0))
      .slice(0, 60)
      .map((b) => ({ b, r: rand() }))
      .sort((a, b) => a.r - b.r)
      // Within a kind, lean toward the era the club reads least.
      .sort((a, b) => eraOrder.indexOf(era(a.b.y)) - eraOrder.indexOf(era(b.b.y)))
      .slice(0, k - mine.length);
    for (const { b } of pool) pick(b, g);
  }
  // Members' ideas lead the row; within each group, deal the kinds out in turn so a long row doesn't show five of
  // one kind together.
  const deal = (list: Pick[]) => {
    const byType = new Map<string, Pick[]>();
    for (const p of list) byType.set(p.genre, [...(byType.get(p.genre) ?? []), p]);
    const out: Pick[] = [];
    for (let i = 0; out.length < list.length; i++) for (const l of byType.values()) if (l[i]) out.push(l[i]);
    return out;
  };
  const dealt = [...deal(picks.filter((p) => p.proposedBy)), ...deal(picks.filter((p) => !p.proposedBy))];
  // Last line of defence: whatever changes above, a grown-ups' club is never shown a young children's book.
  if (!kidsClub) return dealt.filter((p) => !youngKids(BOOKS.find((b) => b.id === p.id)!));
  return dealt;
}

export { GENRES };
