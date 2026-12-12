import data from "@/data/marathons.json";
import { SITE } from "@/lib/site";
import { type DayHours, type Window, daySpan, parseTime, readingWindows } from "@/lib/reading-times";

export { fmtRange, fmtTime, parseTime, toInputTime } from "@/lib/reading-times";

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
/** A day of a read-a-thon: its name, its hours, and the reading times inside them (reading-times.ts). */
export type DaySpec = { label: string } & DayHours;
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
/**
 * Chunks at or above this difficulty go to strong readers. Difficulty (1 to 5) is set by hand in each book's spec
 * (data/marathons/<id>.json) for how hard the text is to read aloud and follow: Isaiah's poetry, a long allegory, a
 * dense sermon. It is not about length or importance, and it doesn't change the pace: every chunk in a day is read
 * at that day's one pace.
 */
export const HARD = 4;
/** What the schedule calls a HARD chunk (Jordan, 12 Dec: "Strong readers" didn't say what it meant). */
export const HARD_LABEL = "Harder text";
export const HARD_NOTE =
  "Dense or poetic passages that are harder to read aloud and follow, like Isaiah or a long sermon. Same pace as the rest. Give these to your most confident readers.";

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
  | {
      kind: "break";
      label: string;
      start: number;
      end: number;
      /** Time together outside the reading times (a meal, games): the organizer's name for it, or "". */
      event?: boolean;
    };

export type DayResult = {
  label: string;
  /** The day's hours. With reading times set, the reading starts later or ends earlier (`reading`). */
  start: number;
  end: number;
  /** The reading times, when the day reads for only part of its hours. */
  reading?: Window[];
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

const span = daySpan;

/** The reading's own span: from the first reading time's start to the last one's end. */
function readSpan(ws: Window[]) {
  return { s: ws[0].s, e: ws[ws.length - 1].e };
}

/**
 * Where a part `dur` minutes long starts, reading from t: at t, or at the next reading time's start when t falls
 * between reading times or the part would end mostly past this reading time's end.
 */
function placeIn(ws: Window[], t: number, dur: number) {
  for (const w of ws) {
    if (t < w.s) return w.s;
    if (t + dur / 2 <= w.e) return t;
  }
  return t;
}

/** Reading minutes left in a day's reading times from t. */
function readingLeft(ws: Window[], t: number) {
  return ws.reduce((a, w) => a + Math.max(0, w.e - Math.max(w.s, t)), 0);
}

/** The time-together row for the gap before reading time `index` (or after the last one). */
function eventRow(d: DaySpec, index: number, start: number, end: number): Row {
  return { kind: "break", label: d.otherTime?.[index]?.trim() ?? "", start, end, event: true };
}

/** Add the time together before the first reading time and after the last, so the day shows its whole hours. */
function frame(d: DaySpec, ws: Window[], rows: Row[], finishAt: number) {
  const { s, e } = span(d);
  const rs = readSpan(ws).s;
  const out = [...rows];
  if (rs > s) out.unshift(eventRow(d, 0, s, rs));
  // From when the reading's done (at the last reading time's end, unless whole parts finish it sooner).
  if (finishAt < e && (ws.length > 1 || readSpan(ws).e < e)) out.push(eventRow(d, ws.length, finishAt, e));
  return out;
}

/**
 * One pace for the whole read-a-thon: in "fit" mode, the book's words over all the reading time left after
 * breaks; in "pace" mode, the set pace.
 */
function onePace(m: Marathon, plan: Plan) {
  if (plan.mode === "pace") return plan.wpm;
  const total = plan.days.reduce((a, d) => a + readingLeft(readingWindows(d), -Infinity), 0);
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
    const ws = readingWindows(plan.days[i]);
    const { s, e } = readSpan(ws);
    let t = s;
    // Leave at least one chunk for each day still to come.
    while (k < m.chunks.length - (n - 1 - i)) {
      const dur = m.chunks[k].words / wpm;
      const at = placeIn(ws, t, dur);
      // Take the chunk if it ends nearer the day's end than stopping before it would.
      if (k > (cuts[cuts.length - 1] ?? 0) && at + dur - e > e - t) break;
      t = at + dur;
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
    const ws = readingWindows(d);
    const read = readSpan(ws);
    let start = read.s;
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
    const fitMinutes = Math.max(1, readingLeft(ws, start) - brk);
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
      // Outside the reading times: time together until the next one.
      const at = placeIn(ws, t, dur);
      if (at > t) {
        rows.push(eventRow(d, ws.findIndex((w) => w.s === at), t, at));
        t = at;
      }
      rows.push({ kind: "chunk", chunk: c, start: t, end: t + dur, done: false });
      t += dur;
      for (const b of plan.breaks.filter((b) => b.after === c.n)) {
        rows.push({ kind: "break", label: b.label, start: t, end: t + b.minutes });
        t += b.minutes;
      }
    }
    const custom = ws.length > 1 || read.s !== s || read.e !== e;
    return {
      label: d.label,
      start: replanDay === i ? start : s,
      end: e,
      reading: custom ? ws : undefined,
      rows: replanDay === i ? rows : frame(d, ws, rows, t),
      words,
      readingMinutes,
      wpm,
      finishAt: t,
      overrun: t - read.e,
    };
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

/** At least 5 minutes of break for every hour (Jordan, 11 Dec): a short break about every hour between the meals. */
export const SHORT_BREAK = { label: "Short break", minutes: 5, every: 60 } as const;

/**
 * Breaks at their times of day: lunch at 12:30 and dinner at 6:00 (45 minutes each) when the reading runs through
 * them, and a 5-minute short break about every hour in between, so no hour goes without one. With reading times set
 * (reading-times.ts), each reading time gets its own: the time together between them is the organizer's.
 */
export function clockBreaks(days: DaySpec[]): ClockBreak[] {
  const out: ClockBreak[] = [];
  days.forEach((d, i) => readingWindows(d).forEach(({ s, e }) => {
    const meals: ClockBreak[] = [];
    for (const [label, at, minutes] of [["Lunch", 12 * 60 + 30, 45], ["Dinner", 18 * 60, 45]] as const) {
      for (const t of [at, at + 1440]) if (s + 60 <= t && t + minutes + 60 <= e) meals.push({ day: i, at: t, label, minutes });
    }
    const marks = [{ at: s, minutes: 0 }, ...meals, { at: e, minutes: 0 }];
    for (let k = 0; k < marks.length - 1; k++) {
      const from = marks[k].at + marks[k].minutes;
      const gap = marks[k + 1].at - from;
      const n = Math.ceil(gap / (SHORT_BREAK.every + SHORT_BREAK.minutes)) - 1;
      for (let j = 1; j <= n; j++) out.push({ day: i, at: Math.round(from + (gap * j) / (n + 1)), label: SHORT_BREAK.label, minutes: SHORT_BREAK.minutes });
    }
    out.push(...meals);
  }));
  return out.sort((a, b) => a.day - b.day || a.at - b.at);
}

/**
 * The reading schedule for any book and any hours (Jordan, 11 Dec): breaks at their times of day (clockBreaks), and
 * the overnight stops put where they keep the pace lowest. Each day then fills its whole window, start to end time,
 * at the pace that takes (Jordan, 11 Dec: "space out the readings as much as possible"), so the days' paces differ
 * only by what whole chunks allow. `wpm` is the fastest day's pace.
 */
export function readingPlan(m: Marathon, daySpecs: DaySpec[]) {
  const n = daySpecs.length;
  const C = m.chunks.length;
  const breaks = clockBreaks(daySpecs);
  // The reading runs in each day's reading times (the whole day unless the organizer set some).
  const wins = daySpecs.map(readingWindows);
  const spans = wins.map(readSpan);
  const prefix = [0];
  for (const c of m.chunks) prefix.push(prefix[prefix.length - 1] + c.words);
  const wordsIn = (a: number, b: number) => prefix[b] - prefix[a];

  // Lay out one day's chunks [a, b) at a pace, putting each break before the chunk its time falls in the first half of.
  const layDay = (i: number, a: number, b: number, wpm: number) => {
    const { s, e } = spans[i];
    const pending = breaks.filter((x) => x.day === i);
    const rows: Row[] = [];
    let t = s;
    for (let k = a; k < b; k++) {
      const dur = m.chunks[k].words / wpm;
      // Outside the reading times: time together until the next one, and its breaks are behind us.
      const at = placeIn(wins[i], t, dur);
      if (at > t) {
        rows.push(eventRow(daySpecs[i], wins[i].findIndex((x) => x.s === at), t, at));
        t = at;
        while (pending.length && pending[0].at < t) pending.shift();
      }
      while (k > a && pending.length && pending[0].at <= t + dur / 2) {
        const x = pending.shift()!;
        const prev = rows[rows.length - 1];
        if (prev.kind === "break" && prev.event) {
          // Straight after time together: no short break, but a meal stays.
          if (x.label === SHORT_BREAK.label) continue;
        } else if (prev.kind === "break") {
          // Two breaks fall between the same chunks: a short one joins the other, a meal takes over a short one.
          if (x.label === SHORT_BREAK.label) {
            if (prev.label === SHORT_BREAK.label) { prev.end += x.minutes; t += x.minutes; }
            continue;
          }
          if (prev.label === SHORT_BREAK.label) { t -= prev.end - prev.start; rows.pop(); }
        }
        rows.push({ kind: "break", label: x.label, start: t, end: t + x.minutes });
        t += x.minutes;
      }
      rows.push({ kind: "chunk", chunk: m.chunks[k], start: t, end: t + dur, done: false });
      t += dur;
    }
    const breakMinutes = rows.reduce((acc, r) => acc + (r.kind === "break" ? r.end - r.start : 0), 0);
    const w = wordsIn(a, b);
    return { label: daySpecs[i].label, start: s, end: e, rows, words: w, readingMinutes: Math.max(1, w / wpm), wpm, finishAt: t, overrun: t - e, breakMinutes };
  };

  // The pace a day needs to read chunks [a, b) in its hours, after its breaks.
  const need = (i: number, a: number, b: number, guess: number) => {
    if (b <= a) return 0;
    let wpm = guess;
    for (let r = 0; r < 6; r++) {
      const d = layDay(i, a, b, wpm);
      const next = d.words / Math.max(1, spans[i].e - spans[i].s - d.breakMinutes);
      if (Math.abs(next - wpm) < 0.05) return Math.max(next, wpm);
      wpm = next;
    }
    return wpm;
  };

  const totalAvail = wins.reduce((acc, ws) => acc + readingLeft(ws, -Infinity), 0) - breaks.reduce((acc, x) => acc + x.minutes, 0);
  const guess = wordsIn(0, C) / Math.max(1, totalAvail);

  // Where the overnight stops go: every day gets at least one chunk, and the busiest day is as light as it can be.
  const best: number[][] = Array.from({ length: n + 1 }, () => Array(C + 1).fill(Infinity));
  const from: number[][] = Array.from({ length: n + 1 }, () => Array(C + 1).fill(0));
  best[0][0] = 0;
  for (let i = 1; i <= n; i++) {
    for (let b = i; b <= C - (n - i); b++) {
      for (let a = i - 1; a < b; a++) {
        if (best[i - 1][a] === Infinity) continue;
        const v = Math.max(best[i - 1][a], need(i - 1, a, b, guess));
        if (v < best[i][b] - 1e-9) { best[i][b] = v; from[i][b] = a; }
      }
    }
  }
  const bounds = [C];
  for (let i = n; i > 0; i--) bounds.unshift(from[i][bounds[0]]);
  // Each day at the pace that ends it right at its end time: never over, and no time left unused.
  const days: DayResult[] = daySpecs.map((_, i) => {
    let w = need(i, bounds[i], bounds[i + 1], best[n][C]);
    let fit = Infinity; // the slowest pace seen that doesn't run over
    for (let r = 0; r < 10; r++) {
      const d = layDay(i, bounds[i], bounds[i + 1], w);
      if (d.overrun <= 0.5) fit = Math.min(fit, w);
      if (Math.abs(d.overrun) <= 0.5) break;
      // Stretch or squeeze the reading by the minutes it's off (breaks may come or go as the times move).
      const reading = d.finishAt - d.start - d.breakMinutes;
      w *= reading / Math.max(1, reading - d.overrun);
    }
    if (fit === Infinity) fit = w;
    const { breakMinutes: _b, ...d } = layDay(i, bounds[i], bounds[i + 1], fit);
    // A few minutes left (a break that would tip it over was left out): give them to the last break.
    const slack = -d.overrun;
    const lb = d.rows.findLastIndex((x) => x.kind === "break");
    // Never time together: it starts and ends at the organizer's times.
    if (slack > 0.5 && slack <= 15 && lb >= 0 && !(d.rows[lb].kind === "break" && d.rows[lb].event)) {
      d.rows[lb].end += slack;
      for (const x of d.rows.slice(lb + 1)) { x.start += slack; x.end += slack; }
      d.finishAt += slack;
      d.overrun = 0;
    }
    // The day's whole hours, with the time together before and after the reading.
    const ev = span(daySpecs[i]);
    const custom = wins[i].length > 1 || wins[i][0].s !== ev.s || wins[i][0].e !== ev.e;
    return { ...d, start: ev.s, end: ev.e, reading: custom ? wins[i] : undefined, rows: frame(daySpecs[i], wins[i], d.rows, d.finishAt) };
  });
  const cuts = bounds.slice(1, -1);
  return { days, cuts, night: cuts[0] ?? C, wpm: Math.max(...days.map((d) => d.wpm)) };
}
