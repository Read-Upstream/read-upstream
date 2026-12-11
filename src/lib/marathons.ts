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
};

export type Marathon = {
  id: string;
  title: string;
  shelf: "Seasonal" | "Scripture" | "Classics" | "Kids today";
  /** The season or holiday it suits ("Christmas", "Easter"…). Puts it on the Seasonal shelf too. */
  season?: string;
  /** Tradition for scripture, author for other books. */
  tradition: string;
  /** What a role-sheet turn ends on: a verse, a paragraph, or (estimated books) a rough part. */
  unit: "verse" | "paragraph" | "part";
  estimated: boolean;
  about: string;
  edition: string;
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
  return `${SITE.repo}/issues/new?title=${encodeURIComponent(`Read-a-thon split: ${title}`)}&body=${encodeURIComponent(body)}`;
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

/** "5:00 PM", or "17:00" with the 24-hour clock. */
export function fmtTime(min: number, format: "12h" | "24h" = "12h") {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const mm = String(m % 60).padStart(2, "0");
  if (format === "24h") return `${String(h).padStart(2, "0")}:${mm}`;
  const ampm = h < 12 ? "AM" : "PM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${mm} ${ampm}`;
}

/** "6:50–7:35 PM" (one AM/PM when both share it), or "18:50–19:35". */
export function fmtRange(a: number, b: number, format: "12h" | "24h" = "12h") {
  const s = fmtTime(a, format);
  const e = fmtTime(b, format);
  if (format === "12h" && s.slice(-2) === e.slice(-2)) return `${s.slice(0, -3)}–${e}`;
  return `${s}–${e}`;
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
  mode: "fit" | "pace";
  wpm: number;
  /** "We're starting chunk N at this time": re-plan the rest from here. */
  replan: { chunk: number; time: string } | null;
};

export type Row =
  | { kind: "chunk"; chunk: Chunk; start: number; end: number; done: boolean }
  | { kind: "break"; label: string; start: number; end: number };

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
    // The stop for the night follows the times (one pace throughout); a preset no longer pins it.
    nightAfter: null,
    breaks: p.breaks.map((b) => ({ ...b })),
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

/**
 * One pace for the whole read-a-thon: in "fit" mode, the book's words over all the reading time left after
 * breaks; in "pace" mode, the set pace.
 */
function onePace(m: Marathon, plan: Plan) {
  if (plan.mode === "pace") return plan.wpm;
  const total = plan.days.reduce((a, d) => a + span(d).e - span(d).s, 0);
  const brk = plan.breaks.reduce((a, b) => a + b.minutes, 0);
  return m.chunks.reduce((a, c) => a + c.words, 0) / Math.max(1, total - brk);
}

/**
 * The last chunk of each day but the last, reading at one pace: a day ends where its time runs out, at the
 * chunk boundary nearest its end time. Before 11 Dec a preset could fix the overnight stop (the Book of Mormon
 * weekend stopped after Mosiah 1–10 whatever the hours) and each day stretched its own chunks to fill its time,
 * so giving Friday more hours made Friday's chunks slower instead of moving the stop (Jordan, 11 Dec).
 */
function walkCuts(m: Marathon, plan: Plan) {
  const n = plan.days.length;
  const wpm = onePace(m, plan);
  const cuts: number[] = [];
  let k = 0;
  for (let i = 0; i < n - 1; i++) {
    const { s, e } = span(plan.days[i]);
    let t = s;
    // Leave at least one chunk for each day still to come.
    while (k < m.chunks.length - (n - 1 - i)) {
      const dur = m.chunks[k].words / wpm;
      // Take the chunk if it ends nearer the day's end than stopping before it would.
      if (k > (cuts[cuts.length - 1] ?? 0) && t + dur - e > e - t) break;
      t += dur;
      k++;
      for (const b of plan.breaks) if (b.after === m.chunks[k - 1].n) t += b.minutes;
    }
    cuts.push(k);
  }
  return cuts;
}

function dayChunks(m: Marathon, cuts: number[], i: number) {
  const from = i === 0 ? 0 : cuts[i - 1];
  const to = i < cuts.length ? cuts[i] : m.chunks.length;
  return m.chunks.slice(from, to);
}

function breakMinutes(plan: Plan, chunks: Chunk[]) {
  const ns = new Set(chunks.map((c) => c.n));
  return plan.breaks.filter((b) => ns.has(b.after)).reduce((a, b) => a + b.minutes, 0);
}

/** Where a two-day plan stops for the night, reading at one pace: where day 1's time runs out. */
export function autoNight(m: Marathon, plan: Plan) {
  return walkCuts({ ...m }, { ...plan, days: plan.days.slice(0, 2) })[0] ?? m.chunks.length;
}

export function schedule(m: Marathon, plan: Plan) {
  const fixedNight = plan.days.length === 2 && plan.nightAfter != null;
  const cuts = fixedNight ? [plan.nightAfter!] : walkCuts(m, plan);
  const night = cuts[0] ?? m.chunks.length;
  // One pace for every day, unless the organizer pinned the overnight stop or re-planned mid-way.
  const shared = !fixedNight ? onePace(m, plan) : null;
  const replanDay = plan.replan ? cuts.filter((c) => plan.replan!.chunk > c).length : -1;

  const days: DayResult[] = plan.days.map((d, i) => {
    const cs = dayChunks(m, cuts, i);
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
    const fitMinutes = Math.max(1, e - start - brk);
    const wpm = plan.mode === "pace" ? plan.wpm : shared !== null && replanDay !== i ? shared : words / fitMinutes;
    const readingMinutes = plan.mode === "pace" ? fitMinutes : Math.max(1, words / wpm);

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
    return { label: d.label, start, end: e, rows, words, readingMinutes, wpm, finishAt: t, overrun: t - e };
  });

  // The overall pace: every word over every minute of reading, across all the days.
  const words = days.reduce((a, d) => a + d.words, 0);
  const reading = days.reduce((a, d) => a + d.readingMinutes, 0);
  return { days, night, cuts, wpm: words / Math.max(1, reading) };
}

export function paceVerdict(wpm: number) {
  if (wpm > 200) return "fast" as const;
  if (wpm < 125) return "slow" as const;
  return "ok" as const;
}

/**
 * Jordan's test (11 Dec): reading 1 Nephi 1–11 (9,778 words) aloud as fast as he could took 50 minutes, about 196
 * words a minute. A schedule at 80% of that or faster gets a warning: few groups can keep it up for hours.
 */
export const FASTEST_TESTED_WPM = 9778 / 50;
export const PACE_WARNING_SHARE = 0.8;
export const PACE_WARNING_WPM = FASTEST_TESTED_WPM * PACE_WARNING_SHARE;
export const paceWarning = (wpm: number) => wpm >= PACE_WARNING_WPM;

/** A break at a time of day, on one day of the read-a-thon. */
export type ClockBreak = { day: number; at: number; label: string; minutes: number };

/**
 * Breaks that follow the clock for any hours: lunch near 12:30 and dinner near 6 when a day spans the meal, and a
 * 15-minute break so no stretch of reading runs past about two hours.
 */
export function clockBreaks(days: DaySpec[]): ClockBreak[] {
  const out: ClockBreak[] = [];
  days.forEach((d, i) => {
    const { s, e } = span(d);
    const meals: ClockBreak[] = [];
    for (const [label, at, minutes] of [["Lunch", 12 * 60 + 30, 45], ["Dinner", 18 * 60, 45]] as const) {
      for (const t of [at, at + 1440]) if (s + 60 <= t && t + minutes + 60 <= e) meals.push({ day: i, at: t, label, minutes });
    }
    // Fill the gaps between the start, the meals and the end with short breaks.
    const marks = [{ at: s, minutes: 0 }, ...meals, { at: e, minutes: 0 }];
    for (let k = 0; k < marks.length - 1; k++) {
      const from = marks[k].at + marks[k].minutes;
      const gap = marks[k + 1].at - from;
      const n = Math.ceil(gap / 120) - 1;
      for (let j = 1; j <= n; j++) out.push({ day: i, at: Math.round(from + (gap * j) / (n + 1)), label: "Stretch", minutes: 15 });
    }
    out.push(...meals);
  });
  return out.sort((a, b) => a.day - b.day || a.at - b.at);
}

/**
 * The reading schedule for any book and any hours: breaks at their times of day (clockBreaks), and every chunk read
 * at one overall pace, all the words over all the reading minutes left after the breaks. Each day ends at the chunk
 * boundary nearest its end time, so the overnight stop moves with the hours (Jordan, 11 Dec).
 */
export function readingPlan(m: Marathon, daySpecs: DaySpec[]) {
  const breaks = clockBreaks(daySpecs);
  const total = daySpecs.reduce((a, d) => a + span(d).e - span(d).s, 0);
  const words = m.chunks.reduce((a, c) => a + c.words, 0);
  const lay = (wpm: number) => {
    const n = daySpecs.length;
    let k = 0;
    let used = 0;
    const cuts: number[] = [];
    const days: DayResult[] = daySpecs.map((d, i) => {
      const { s, e } = span(d);
      const last = i === n - 1;
      const pending = breaks.filter((b) => b.day === i);
      const rows: Row[] = [];
      let t = s;
      let w = 0;
      const first = k;
      while (k < m.chunks.length) {
        if (!last && k >= m.chunks.length - (n - 1 - i)) break;
        const dur = m.chunks[k].words / wpm;
        // A break whose time comes before the middle of the next chunk goes first.
        while (pending.length && pending[0].at <= t + dur / 2 && pending[0].at < e) {
          const b = pending.shift()!;
          rows.push({ kind: "break", label: b.label, start: t, end: t + b.minutes });
          t += b.minutes;
          used += b.minutes;
        }
        if (!last && k > first && t + dur - e > e - t) break;
        rows.push({ kind: "chunk", chunk: m.chunks[k], start: t, end: t + dur, done: false });
        t += dur;
        w += m.chunks[k].words;
        k++;
      }
      // A trailing break: drop it rather than end the day on one.
      while (rows.length && rows[rows.length - 1].kind === "break") {
        const b = rows.pop()!;
        used -= b.end - b.start;
        t -= b.end - b.start;
      }
      if (!last) cuts.push(k);
      return { label: d.label, start: s, end: e, rows, words: w, readingMinutes: Math.max(1, w / wpm), wpm, finishAt: t, overrun: t - e };
    });
    return { days, cuts, used };
  };
  // The pace depends on which breaks fall inside the reading, and they on the pace: settle it in a few rounds.
  let wpm = words / Math.max(1, total - breaks.reduce((a, b) => a + b.minutes, 0));
  let r = lay(wpm);
  for (let i = 0; i < 4; i++) {
    const next = words / Math.max(1, total - r.used);
    if (Math.abs(next - wpm) < 0.5) break;
    wpm = next;
    r = lay(wpm);
  }
  return { days: r.days, cuts: r.cuts, night: r.cuts[0] ?? m.chunks.length, wpm };
}
