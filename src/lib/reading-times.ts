/**
 * Clock times for read-a-thons, and the reading time inside an event's hours (Jordan, 12 Dec: "I do not want the
 * whole event to be reading. I want to allocate a 3 hr portion of it to reading"). Safe on the client and the
 * server, with no book data, so forms and the organizer tools can use it.
 *
 * A day has its event hours (start and end) and, optionally, one or more reading times inside them. With none set
 * the whole day is reading, as before. The time outside the reading times is time together: dinner, games, a
 * service project. The organizer can name each stretch of it ("Dinner and games").
 */

export type TimeBlock = { start: string; end: string };

export type DayHours = {
  start: string;
  end: string;
  /** When the reading happens, inside the hours above. Unset: the whole day. */
  reading?: TimeBlock[];
  /**
   * What the time outside reading is for, in the organizer's words: [before the first reading time, between the
   * first and second, …, after the last]. Missing or empty: no name.
   */
  otherTime?: string[];
};

/** The most reading times a day can have. */
export const MAX_READING_TIMES = 4;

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

/** A day's hours in minutes from its midnight; an end at or before the start runs past midnight. */
export function daySpan(d: { start: string; end: string }) {
  const s = parseTime(d.start);
  let e = parseTime(d.end);
  if (e <= s) e += 1440;
  return { s, e };
}

/** A reading time in minutes on the day's own clock (after midnight counts on past 1440), or null if it's outside the hours. */
function blockSpan(b: TimeBlock, s: number, e: number) {
  let a = parseTime(b.start);
  let z = parseTime(b.end);
  while (z <= a) z += 1440;
  if (a < s) {
    if (z > s) a = s;
    else { a += 1440; z += 1440; }
  }
  if (a >= e) return null;
  return { s: a, e: Math.min(z, e) };
}

export type Window = { s: number; e: number };

/**
 * When the reading happens, in order, inside the day's hours: the reading times set, clipped to the hours and joined
 * where they overlap, or the whole day when none are set (or none fall inside it).
 */
export function readingWindows(d: DayHours): Window[] {
  const { s, e } = daySpan(d);
  const ws = (d.reading ?? [])
    .map((b) => blockSpan(b, s, e))
    .filter((w): w is Window => w !== null && w.e - w.s >= 5)
    .sort((x, y) => x.s - y.s);
  const out: Window[] = [];
  for (const w of ws) {
    const last = out[out.length - 1];
    if (last && w.s <= last.e) last.e = Math.max(last.e, w.e);
    else out.push({ ...w });
  }
  return out.length ? out : [{ s, e }];
}

/** True when the day reads for only part of its hours. */
export function hasReadingTimes(d: DayHours) {
  const { s, e } = daySpan(d);
  const ws = readingWindows(d);
  return !(ws.length === 1 && ws[0].s === s && ws[0].e === e);
}

/** Minutes of reading time in the day. */
export function readingMinutesOf(d: DayHours) {
  return readingWindows(d).reduce((a, w) => a + w.e - w.s, 0);
}

/**
 * The time outside reading, in order: before the first reading time (index 0), between reading times, and after
 * the last (index = number of reading times). Each with the organizer's name for it, if any.
 */
export function otherTimes(d: DayHours): { index: number; start: number; end: number; label: string }[] {
  const { s, e } = daySpan(d);
  const ws = readingWindows(d);
  const edges = [s, ...ws.flatMap((w) => [w.s, w.e]), e];
  const out: { index: number; start: number; end: number; label: string }[] = [];
  for (let i = 0; i <= ws.length; i++) {
    const a = edges[2 * i];
    const b = edges[2 * i + 1];
    if (b > a) out.push({ index: i, start: a, end: b, label: d.otherTime?.[i]?.trim() ?? "" });
  }
  return out;
}

/** What a stretch of time together is called on the schedule when the organizer didn't name it. */
export const OTHER_TIME_LABEL = "Time together";

/** "Reading 6:00–9:00 PM", or "Reading 3:00–4:30 and 6:00–7:30 PM". Empty when the whole day is reading. */
export function readingTimesText(d: DayHours, format: "12h" | "24h" = "12h") {
  if (!hasReadingTimes(d)) return "";
  const parts = readingWindows(d).map((w) => fmtRange(w.s, w.e, format));
  const list = parts.length <= 2 ? parts.join(" and ") : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
  return `Reading ${list}`;
}
