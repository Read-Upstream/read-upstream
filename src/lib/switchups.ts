import "server-only";
import booksData from "@/data/books.json";
import genresData from "@/data/book-genres.json";
import { GENRES, genreLabel, type GenreCode, type Mix } from "./genres";
import { todayISO } from "./dates";
import type { ChapterWithMeetings } from "./types";

/**
 * Weekly "switch it up" picks: six catalog books chosen for what would diversify a
 * club's reading most, given its target mix. Same six all week; new ones each Monday.
 */

type Book = { id: number; t: string; a: string; y: number | null; c?: number };
export type Pick = { id: number; title: string; author: string; year: number | null; genre: string; reason: string };
export type MixReport = { window: number; counts: Partial<Record<GenreCode, number>>; unknown: number };

const BOOKS = (booksData as { books: Book[] }).books;
const GENRE = genresData as Record<string, GenreCode>;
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

/** Monday of this week (Mountain time), used as the weekly seed. */
export function weekOf(iso = todayISO()) {
  const d = new Date(iso + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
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

/** What the club's recent reading looks like by type. */
export function mixReport(c: ChapterWithMeetings, today = todayISO()): MixReport & { eras: Record<string, number> } {
  const past = c.meetings.filter((m) => m.date < today && m.book_title).slice(-WINDOW);
  const counts: Partial<Record<GenreCode, number>> = {};
  const eras: Record<string, number> = { old: 0, mid: 0, new: 0 };
  let unknown = 0;
  for (const m of past) {
    const b = BY_TITLE.get(norm(m.book_title!));
    if (!b) {
      unknown++;
      continue;
    }
    const g = GENRE[String(b.id)];
    counts[g] = (counts[g] ?? 0) + 1;
    eras[era(b.y)]++;
  }
  return { window: past.length - unknown, counts, unknown, eras };
}

export function weeklyPicks(c: ChapterWithMeetings, mix: Mix, exclude: string[] = [], week = weekOf()): Pick[] {
  const targets = Object.entries(mix.targets) as [GenreCode, number][];
  if (!targets.length) return [];
  const rep = mixReport(c);
  const n = rep.window;
  // How far below target each type is; if the club is right on target, follow the targets.
  let weights = targets.map(([g, t]) => [g, Math.max(0, t / 100 - (n ? (rep.counts[g] ?? 0) / n : 0))] as const);
  if (weights.every(([, w]) => w === 0)) weights = targets.map(([g, t]) => [g, t / 100] as const);
  const total = weights.reduce((s, [, w]) => s + w, 0);
  // Largest-remainder split of the six slots.
  const raw = weights.map(([g, w]) => ({ g, exact: (w / total) * COUNT }));
  const slots = new Map(raw.map((r) => [r.g, Math.floor(r.exact)]));
  let left = COUNT - [...slots.values()].reduce((a, b) => a + b, 0);
  for (const r of [...raw].sort((a, b) => (b.exact % 1) - (a.exact % 1))) {
    if (left <= 0) break;
    slots.set(r.g, (slots.get(r.g) ?? 0) + 1);
    left--;
  }

  const seen = new Set([...c.meetings.map((m) => m.book_title ?? ""), ...exclude].filter(Boolean).map(norm));
  const rand = seeded(`${c.id}:${week}`);
  const eraOrder = (["old", "mid", "new"] as const).slice().sort((a, b) => rep.eras[a] - rep.eras[b]);
  const picks: Pick[] = [];
  for (const [g, k] of slots) {
    if (!k) continue;
    const pool = BOOKS.filter((b) => GENRE[String(b.id)] === g && !seen.has(norm(b.t)))
      .sort((a, b) => (b.c ?? 0) - (a.c ?? 0))
      .slice(0, 60)
      .map((b) => ({ b, r: rand() }))
      .sort((a, b) => a.r - b.r)
      // Within a type, lean toward the era the club reads least.
      .sort((a, b) => eraOrder.indexOf(era(a.b.y)) - eraOrder.indexOf(era(b.b.y)))
      .slice(0, k);
    const t = mix.targets[g] ?? 0;
    const have = rep.counts[g] ?? 0;
    for (const { b } of pool) {
      seen.add(norm(b.t));
      picks.push({
        id: b.id,
        title: b.t,
        author: b.a,
        year: b.y,
        genre: genreLabel(g),
        reason: n ? `${genreLabel(g)}: ${have} of your last ${n}, target ${t}%` : `${genreLabel(g)}: target ${t}%`,
      });
    }
  }
  return picks;
}

export { GENRES };
