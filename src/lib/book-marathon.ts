/**
 * A read-a-thon for any book, worked out from its page count. The curated books (src/data/marathons.json) have
 * hand-made chunks and counted words; a book found by search has neither, so this estimates both. Safe on the
 * client and the server.
 *
 * The formula, in plain terms:
 *   1. Words: pages × 275 (a typical printed page of a novel or nonfiction book holds 250 to 300 words).
 *   2. Reading time: words ÷ 160 words a minute, the pace groups reading aloud with handoffs usually keep.
 *   3. Chunks: about 30 minutes of reading each (4,800 words), split by page ("Pages 1–18").
 *   4. Formats: every standard format (one evening, one day, a weekend…) whose reading time, after its breaks,
 *      the group could read at 130 to 215 words a minute, best fit first. Each break sits after the chunk that
 *      ends nearest its usual time (lunch near 12:30). The same rule builds the curated books' formats
 *      (scripts/build_marathons.py). Too short or too long for all of them: one sized to the book.
 */
import { type Chunk, type Marathon, type Preset, STEADY_WPM, getMarathon, parseTime, toInputTime } from "./marathons";

export const WORDS_PER_PAGE = 275;
export const MIN_PAGES = 10;
export const MAX_PAGES = 3000;
const CHUNK_WORDS = 4800;
const WPM_LOW = 130;
const WPM_HIGH = 215; // in step with scripts/build_marathons.py

/** A book picked by search for a read-a-thon: stored on the invite in place of a curated book. */
export type OwnBook = { title: string; author: string; pages: number };

/** The marathonId of an invite for a searched book. */
export const OWN_BOOK_ID = "own";

type Format = [id: string, name: string, days: [string, string, string][], breaks: [string, string, number][]];

const FORMATS: Format[] = [
  ["evening", "One evening", [["Evening", "18:00", "21:30"]], [["Hot cocoa", "19:45", 15]]],
  ["morning", "One morning", [["Morning", "08:30", "11:30"]], [["Snack", "10:00", 15]]],
  ["afternoon", "One afternoon", [["Afternoon", "12:30", "17:30"]], [["Snack", "15:00", 15]]],
  ["day", "One day", [["Saturday", "08:30", "18:00"]], [["Activity", "10:45", 20], ["Lunch", "12:30", 45], ["Activity", "15:30", 20]]],
  ["long-day", "One long day", [["Saturday", "07:30", "21:30"]], [["Activity", "10:15", 20], ["Lunch", "12:30", 45], ["Activity", "15:30", 20], ["Dinner", "18:00", 45]]],
  ["fri-sat", "Friday night and Saturday", [["Friday", "18:00", "21:30"], ["Saturday", "08:30", "18:00"]], [["Lunch", "12:30", 45], ["Activity", "15:30", 20]]],
  ["weekend", "Weekend read-a-thon", [["Friday", "17:00", "24:00"], ["Saturday", "07:00", "20:00"]], [["Dinner", "18:45", 45], ["Lunch", "12:30", 45], ["Activity", "15:30", 20]]],
  ["two-evenings", "Two evenings", [["Evening 1", "18:00", "21:30"], ["Evening 2", "18:00", "21:30"]], [["Snack", "19:45", 15], ["Snack", "19:45", 15]]],
  ["two-days", "Two full days", [["Day 1", "08:00", "20:00"], ["Day 2", "08:00", "20:00"]], [["Lunch", "12:30", 45], ["Dinner", "17:30", 45], ["Lunch", "12:30", 45], ["Dinner", "17:30", 45]]],
  ["two-long-days", "Two long days", [["Day 1", "07:00", "22:30"], ["Day 2", "07:00", "22:30"]], [["Lunch", "12:30", 45], ["Dinner", "18:00", 45], ["Lunch", "12:30", 45], ["Dinner", "18:00", 45]]],
];

const spanOf = (s: string, e: string) => {
  const a = parseTime(s);
  const b = parseTime(e);
  return { a, b: b > a ? b : b + 1440 };
};

/** Chunks of about half an hour each, split evenly by page. */
export function pageChunks(pages: number): Chunk[] {
  const n = Math.max(1, Math.min(pages, Math.round((pages * WORDS_PER_PAGE) / CHUNK_WORDS)));
  return Array.from({ length: n }, (_, i) => {
    const from = Math.floor((i * pages) / n) + 1;
    const to = Math.floor(((i + 1) * pages) / n);
    return {
      n: i + 1,
      label: from === to ? `Page ${from}` : `Pages ${from}–${to}`,
      from: String(from),
      to: String(to),
      words: (to - from + 1) * WORDS_PER_PAGE,
      verses: 0,
      difficulty: 3,
    };
  });
}

/** One format laid over these chunks: days split by share of time, each break after the chunk nearest its time. */
function fit(chunks: Chunk[], [id, name, days, meals]: Format): { preset: Preset; wpm: number } | null {
  const words = chunks.reduce((a, c) => a + c.words, 0);
  const spans = days.map(([, s, e]) => spanOf(s, e));
  const total = spans.reduce((a, x) => a + x.b - x.a, 0);
  const avail = total - meals.reduce((a, [, , m]) => a + m, 0);
  const wpm = words / Math.max(1, avail);
  if (wpm < WPM_LOW || wpm > WPM_HIGH) return null;
  const breaks: Preset["breaks"] = [];
  const left = [...meals];
  let n = 0;
  let used = 0;
  spans.forEach(({ a, b }, di) => {
    const last = di === spans.length - 1;
    const share = last ? words - used : (words * (b - a)) / total;
    let t = a;
    let w = 0;
    const ends: [number, number][] = [];
    while (n < chunks.length && (last || w < share * 0.98)) {
      w += chunks[n].words;
      t += chunks[n].words / wpm;
      ends.push([chunks[n].n, t]);
      n++;
    }
    used += w;
    const today = new Set<string>();
    for (const meal of [...left]) {
      const at = parseTime(meal[1]);
      // One lunch a day: a second "Lunch" waits for the next day.
      if (!(a < at && at < b) || (!last && today.has(meal[0]))) continue;
      today.add(meal[0]);
      left.splice(left.indexOf(meal), 1);
      const near = ends.filter(([cn]) => cn < chunks.length).sort((x, y) => Math.abs(x[1] - at) - Math.abs(y[1] - at))[0];
      if (near && !breaks.some((x) => x.after === near[0])) breaks.push({ after: near[0], label: meal[0], minutes: meal[2] });
    }
  });
  const preset: Preset = {
    id,
    name,
    days: days.map(([label, start, end]) => ({ label, start, end })),
    breaks: breaks.sort((x, y) => x.after - y.after),
  };
  return { preset, wpm };
}

/** For a book no standard format fits: its reading time at a steady pace, with a 15-minute break every 90 minutes. */
function sized(chunks: Chunk[]): Preset {
  const words = chunks.reduce((a, c) => a + c.words, 0);
  const reading = words / STEADY_WPM;
  const days = Math.max(1, Math.ceil(reading / 600));
  const perDay = reading / days;
  const breaksPerDay = Math.floor(perDay / 90);
  const length = Math.ceil((perDay + breaksPerDay * 15) / 15) * 15;
  const start = perDay <= 240 ? parseTime("18:00") - Math.max(0, length - 240) : parseTime("08:30");
  const per = Math.ceil(chunks.length / days);
  const breaks: Preset["breaks"] = [];
  for (let d = 0; d < days; d++) {
    const first = d * per;
    const count = Math.min(per, chunks.length - first);
    for (let k = 1; k <= breaksPerDay; k++) {
      const after = first + Math.round((count * k) / (breaksPerDay + 1));
      if (after > first && after < chunks.length && !breaks.some((b) => b.after === after)) breaks.push({ after, label: "Break", minutes: 15 });
    }
  }
  return {
    id: "fitted",
    name: days === 1 ? (perDay <= 240 ? "One sitting" : "One day") : `${days} days`,
    days: Array.from({ length: days }, (_, i) => ({
      label: days === 1 ? (perDay <= 240 ? "The reading" : "The day") : `Day ${i + 1}`,
      start: toInputTime(start),
      end: toInputTime(start + length),
    })),
    breaks,
  };
}

/** Formats for these chunks: the standard ones that fit, closest to a steady pace first; else one sized to the book. */
export function formatsFor(chunks: Chunk[]): Preset[] {
  const fits = FORMATS.map((f) => fit(chunks, f))
    .filter((x): x is { preset: Preset; wpm: number } => x !== null)
    .sort((x, y) => Math.abs(x.wpm - STEADY_WPM) - Math.abs(y.wpm - STEADY_WPM))
    .map((x) => x.preset);
  return fits.length ? fits : [sized(chunks)];
}

/** The read-a-thon for a searched book: estimated chunks and formats from its page count. */
export function bookMarathon(b: OwnBook): Marathon {
  const chunks = pageChunks(b.pages);
  const words = chunks.reduce((a, c) => a + c.words, 0);
  return {
    id: OWN_BOOK_ID,
    title: b.title,
    shelf: "Classics",
    tradition: b.author,
    unit: "part",
    estimated: true,
    about: "",
    edition: `Times estimated from ${b.pages} pages at about ${WORDS_PER_PAGE} words a page.`,
    contributors: [],
    presets: formatsFor(chunks),
    textName: b.title,
    textSource: "",
    words,
    chapters: chunks.length,
    chunks,
  };
}

/** The book an invite reads: a curated read-a-thon, or the searched book it stores. */
export function eventMarathon(d: { marathonId: string; book?: OwnBook }): Marathon | undefined {
  if (d.marathonId === OWN_BOOK_ID) return d.book ? bookMarathon(d.book) : undefined;
  return getMarathon(d.marathonId);
}
