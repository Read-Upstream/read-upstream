import data from "@/data/marathons.json";
import { SITE } from "@/lib/site";

export type Chunk = {
  n: number;
  label: string;
  from: string;
  to: string;
  words: number;
  verses: number;
  difficulty: number;
  setup?: string;
};

export type Break = { after: number; label: string; minutes: number };
export type DaySpec = { label: string; start: string; end: string };
export type Preset = {
  id: string;
  name: string;
  days: DaySpec[];
  nightAfter?: number;
  breaks: Break[];
  finishMinutes: number;
};

export type Marathon = {
  id: string;
  title: string;
  shelf: "Scripture" | "Classics" | "Kids today";
  /** Tradition for scripture, author for other books. */
  tradition: string;
  /** What a role-sheet turn ends on: a verse, a paragraph, or (estimated books) a rough part. */
  unit: "verse" | "paragraph" | "part";
  estimated: boolean;
  about: string;
  edition: string;
  finish: { passage: string; note: string };
  contributors: string[];
  presets: Preset[];
  textName: string;
  textSource: string;
  words: number;
  chapters: number;
  chunks: Chunk[];
};

export const MARATHONS = data.marathons as Marathon[];

export function getMarathon(id: string) {
  return MARATHONS.find((m) => m.id === id);
}

export function suggestUrl(title: string) {
  const body = "Which chunks would you change, and why? (For example: split a long chunk at a natural break.)\n\n";
  return `${SITE.repo}/issues/new?title=${encodeURIComponent(`Marathon split: ${title}`)}&body=${encodeURIComponent(body)}`;
}

/** Groups reading aloud with handoffs between readers usually land here. */
export const STEADY_WPM = 160;
export const TYPICAL_LOW = 150;
export const TYPICAL_HIGH = 180;
/** Chunks at or above this difficulty go to strong readers. */
export const HARD = 4;

export function readingHours(words: number, wpm = STEADY_WPM) {
  return words / wpm / 60;
}

export function fmtHours(h: number) {
  const whole = Math.floor(h);
  const half = h - whole >= 0.25 && h - whole < 0.75;
  const rounded = h - whole >= 0.75 ? whole + 1 : whole;
  return half ? `${whole}½` : String(rounded);
}

export function fmtDuration(min: number) {
  const m = Math.round(min);
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (h === 0) return `${r} min`;
  return r === 0 ? `${h} h` : `${h} h ${r} min`;
}

export function parseTime(s: string) {
  const [h, m] = s.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function fmtTime(min: number) {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const mm = String(m % 60).padStart(2, "0");
  const ampm = h < 12 ? "AM" : "PM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${mm} ${ampm}`;
}

export function toInputTime(min: number) {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

export type Plan = {
  days: DaySpec[];
  /** Last chunk read on day 1 of a two-day plan. null = choose automatically. */
  nightAfter: number | null;
  breaks: Break[];
  finishMinutes: number;
  mode: "fit" | "pace";
  wpm: number;
  /** "We're starting chunk N at this time": re-plan the rest from here. */
  replan: { chunk: number; time: string } | null;
};

export type Row =
  | { kind: "chunk"; chunk: Chunk; start: number; end: number; done: boolean }
  | { kind: "break"; label: string; start: number; end: number }
  | { kind: "finish"; start: number; end: number };

export type DayResult = {
  label: string;
  start: number;
  end: number;
  rows: Row[];
  words: number;
  readingMinutes: number;
  wpm: number;
  finishAt: number;
  /** Minutes past the planned end (pace mode). Negative = early. */
  overrun: number;
};

export function planFromPreset(p: Preset): Plan {
  return {
    days: p.days.map((d) => ({ ...d })),
    nightAfter: p.days.length > 1 ? (p.nightAfter ?? null) : null,
    breaks: p.breaks.map((b) => ({ ...b })),
    finishMinutes: p.finishMinutes,
    mode: "fit",
    wpm: STEADY_WPM,
    replan: null,
  };
}

function span(d: DaySpec) {
  const s = parseTime(d.start);
  let e = parseTime(d.end);
  if (e <= s) e += 1440;
  return { s, e };
}

function dayChunks(m: Marathon, plan: Plan, night: number, i: number) {
  if (plan.days.length === 1) return m.chunks;
  return i === 0 ? m.chunks.slice(0, night) : m.chunks.slice(night);
}

function breakMinutes(plan: Plan, chunks: Chunk[]) {
  const ns = new Set(chunks.map((c) => c.n));
  return plan.breaks.filter((b) => ns.has(b.after)).reduce((a, b) => a + b.minutes, 0);
}

/** Split point that gives both days the closest pace. */
export function autoNight(m: Marathon, plan: Plan) {
  let best = Math.round(m.chunks.length / 2);
  let bestGap = Infinity;
  for (let k = 1; k < m.chunks.length; k++) {
    const paces = [0, 1].map((i) => {
      const cs = dayChunks(m, plan, k, i);
      const { s, e } = span(plan.days[i]);
      const avail = e - s - breakMinutes(plan, cs) - (i === 1 ? plan.finishMinutes : 0);
      return avail > 0 ? cs.reduce((a, c) => a + c.words, 0) / avail : Infinity;
    });
    const gap = Math.abs(paces[0] - paces[1]);
    if (gap < bestGap) {
      bestGap = gap;
      best = k;
    }
  }
  return best;
}

export function schedule(m: Marathon, plan: Plan) {
  const two = plan.days.length > 1;
  const night = two ? (plan.nightAfter ?? autoNight(m, plan)) : m.chunks.length;
  const replanDay = plan.replan ? (two && plan.replan.chunk > night ? 1 : 0) : -1;

  const days: DayResult[] = plan.days.map((d, i) => {
    const cs = dayChunks(m, plan, night, i);
    const last = i === plan.days.length - 1;
    const { s, e } = span(d);
    let start = s;
    let done = (c: Chunk) => replanDay > i || (replanDay === i && c.n < plan.replan!.chunk);
    if (replanDay === i) {
      start = parseTime(plan.replan!.time);
      // the re-plan time is on the same day; allow past-midnight starts
      while (start < s - 120) start += 1440;
    }
    if (replanDay > i) done = () => true;
    const todo = cs.filter((c) => !done(c));
    const words = todo.reduce((a, c) => a + c.words, 0);
    const brk = breakMinutes(plan, todo);
    const readingMinutes = Math.max(1, e - start - brk - (last ? plan.finishMinutes : 0));
    const wpm = plan.mode === "fit" ? words / readingMinutes : plan.wpm;

    const rows: Row[] = [];
    let t = start;
    for (const c of cs) {
      if (done(c)) {
        rows.push({ kind: "chunk", chunk: c, start: t, end: t, done: true });
        continue;
      }
      const dur = c.words / wpm;
      rows.push({ kind: "chunk", chunk: c, start: t, end: t + dur, done: false });
      t += dur;
      for (const b of plan.breaks.filter((b) => b.after === c.n)) {
        rows.push({ kind: "break", label: b.label, start: t, end: t + b.minutes });
        t += b.minutes;
      }
    }
    if (last && plan.finishMinutes > 0) {
      rows.push({ kind: "finish", start: t, end: t + plan.finishMinutes });
      t += plan.finishMinutes;
    }
    return { label: d.label, start, end: e, rows, words, readingMinutes, wpm, finishAt: t, overrun: t - e };
  });

  return { days, night };
}

export function paceVerdict(wpm: number) {
  if (wpm > 200) return "fast" as const;
  if (wpm < 125) return "slow" as const;
  return "ok" as const;
}

/* ---------- Role sheet ---------- */

export type PublicChunk = Chunk & { chapters: { book: string; chapter: number; words: number[]; single?: boolean }[] };
export type Reader = { name: string; strength: number };
export type Turn = { reader: number; ref: string; words: number };
export type ChunkTurns = { chunk: Chunk; hard: boolean; turns: Turn[] };

function refFor(
  ch: { book: string; chapter: number; single?: boolean },
  v1: number,
  v2: number,
  prevBook: string | null,
  unit: Marathon["unit"],
) {
  const span = v1 === v2 ? `${v1}` : `${v1}\u2013${v2}`;
  if (unit === "verse") return `${ch.book === prevBook ? "" : `${ch.book} `}${ch.chapter}:${span}`;
  const name = ch.single ? ch.book : `${ch.book} ${ch.chapter}`;
  return unit === "paragraph" ? `${name}, \u00b6${span}` : `${name}, part ${span}`;
}

/**
 * Cut each chunk into turns of about `turnWords` words at verse (or paragraph) breaks (never across
 * chapters), then hand turns out one voice at a time. Hard chunks go only to strong
 * readers (strength 4 or 5, or the two strongest if fewer). Stronger readers carry a
 * little more of the load. Nobody reads two turns in a row.
 */
export function assignRoles(chunks: PublicChunk[], readers: Reader[], turnWords: number, unit: Marathon["unit"] = "verse"): ChunkTurns[] {
  const people = readers.map((r, i) => ({ ...r, i, load: 0 })).filter((r) => r.name.trim());
  if (people.length === 0) return [];
  const weight = (s: number) => 0.4 + 0.2 * s;
  const strongest = [...people].sort((a, b) => b.strength - a.strength);
  const strongPool = people.filter((p) => p.strength >= 4);
  const hardPool = strongPool.length >= 2 ? strongPool : strongest.slice(0, Math.min(2, people.length));
  let prev = -1;

  return chunks.map((c) => {
    const hard = c.difficulty >= HARD;
    const pool = hard ? hardPool : people;
    const turns: Turn[] = [];
    let lastBook: string | null = null;
    for (const ch of c.chapters) {
      let v = 0;
      while (v < ch.words.length) {
        const startV = v;
        let w = 0;
        // fill to about turnWords; don't leave a scrap under a third of a turn
        while (v < ch.words.length && (w < turnWords || ch.words.slice(v).reduce((a, b) => a + b, 0) < turnWords / 3)) {
          w += ch.words[v];
          v++;
        }
        const choices = pool.length > 1 ? pool.filter((p) => p.i !== prev) : pool;
        const who = choices.reduce((best, p) => (p.load / weight(p.strength) < best.load / weight(best.strength) ? p : best));
        who.load += w;
        prev = who.i;
        turns.push({ reader: who.i, ref: refFor(ch, startV + 1, v, lastBook, unit), words: w });
        lastBook = ch.book;
      }
    }
    return { chunk: c, hard, turns };
  });
}
