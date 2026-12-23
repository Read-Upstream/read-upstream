/**
 * Reading a club's past books from whatever they have: a spreadsheet pasted in
 * (tab-separated), a CSV (including our own download), or plain lines like
 * "Jaws by Peter Benchley, June 2019 (4.5)". Pure functions, used on the phone
 * for the preview and again on the server before saving.
 */
import type { DatePrecision, Meeting } from "./types";
import { isUndated } from "./dates";

export type HistoryRow = {
  title: string;
  author: string | null;
  /** YYYY-MM-DD, or null when the line had no date. */
  date: string | null;
  precision: DatePrecision;
  rating: number | null;
};

export const MAX_HISTORY_ROWS = 400;

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MONTH_RE = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?";

const pad = (n: number) => String(n).padStart(2, "0");
function iso(y: number, m: number, d: number) {
  const dt = new Date(Date.UTC(y, m - 1, d, 12));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  return `${y}-${pad(m)}-${pad(d)}`;
}
const fullYear = (y: number) => (y < 100 ? 2000 + y : y);
const okYear = (y: number) => y >= 1900 && y <= 2100;
const monthIdx = (s: string) => MONTHS.indexOf(s.slice(0, 3).toLowerCase()) + 1;

type Found = { date: string; precision: DatePrecision; match: string };

/** Finds the first date in a piece of text, and how precise it is. */
export function findDate(text: string): Found | null {
  const tries: [RegExp, (m: RegExpExecArray) => Found | null][] = [
    // 2019-06-15, 2019/6/15
    [/\b(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})\b/, (m) => wrap(iso(+m[1], +m[2], +m[3]), "day", m)],
    // 6/15/2019, 6/15/19 (US order)
    [/\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})\b/, (m) => wrap(iso(fullYear(+m[3]), +m[1], +m[2]), "day", m)],
    // June 15, 2019 / Jun 15 2019
    [new RegExp(`\\b${MONTH_RE}\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(\\d{4})\\b`, "i"), (m) => wrap(iso(+m[3], monthIdx(m[1]), +m[2]), "day", m)],
    // 15 June 2019
    [new RegExp(`\\b(\\d{1,2})\\s+${MONTH_RE},?\\s+(\\d{4})\\b`, "i"), (m) => wrap(iso(+m[3], monthIdx(m[2]), +m[1]), "day", m)],
    // June 2019 / Jun '19
    [new RegExp(`\\b${MONTH_RE},?\\s+(?:'(\\d{2})|(\\d{4}))\\b`, "i"), (m) => wrap(iso(m[2] ? fullYear(+m[2]) : +m[3], monthIdx(m[1]), 1), "month", m)],
    // 2019-06, 6/2019
    [/\b(\d{4})[-/](\d{1,2})\b(?![-/]\d)/, (m) => wrap(iso(+m[1], +m[2], 1), "month", m)],
    [/\b(\d{1,2})\/(\d{4})\b/, (m) => wrap(iso(+m[2], +m[1], 1), "month", m)],
    // A year on its own
    // A year on its own; the last one, since a title can start with a year ("1929 by Andrew Ross Sorkin, 2021")
    [/\b(19\d{2}|20\d{2})\b(?!.*\b(?:19|20)\d{2}\b)/, (m) => wrap(iso(+m[1], 1, 1), "year", m)],
  ];
  for (const [re, f] of tries) {
    const m = re.exec(text);
    if (!m) continue;
    const r = f(m);
    if (r && okYear(Number(r.date.slice(0, 4)))) return r;
  }
  return null;
}
function wrap(date: string | null, precision: DatePrecision, m: RegExpExecArray): Found | null {
  return date ? { date, precision, match: m[0] } : null;
}

/** "4.5", "4/5", "4.5 stars", "★★★★" -> 4.5. Only whole and half stars from 1 to 5. */
function findRating(text: string): { rating: number; match: string } | null {
  const stars = /★+½?/.exec(text);
  if (stars) {
    const n = (stars[0].match(/★/g)?.length ?? 0) + (stars[0].includes("½") ? 0.5 : 0);
    if (n >= 1 && n <= 5) return { rating: n, match: stars[0] };
  }
  const m = /\(?\b([1-5](?:\.[05])?)\s*(?:\/\s*5|stars?|out of 5)\)?/i.exec(text) ?? /\(([1-5](?:\.[05])?)\)/.exec(text);
  if (m) return { rating: Number(m[1]), match: m[0] };
  return null;
}
function ratingCell(cell: string): number | null {
  const r = findRating(cell);
  if (r) return r.rating;
  return /^[1-5](?:\.[05])?$/.test(cell.trim()) ? Number(cell.trim()) : null;
}

const tidy = (s: string) =>
  s
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^(?:\d{1,3}[.)]\s+|[-–—•*#]\s*)/, "") // list numbering or bullets
    .replace(/^[\s\-–—:;,|]+|[\s\-–—:;,|]+$/g, "")
    .replace(/^["“”']+|["“”']+$/g, "")
    .trim();

/** Splits one CSV line, honoring quotes. */
function splitCsv(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') q = false;
      else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") {
      out.push(cur);
      cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out.map((c) => c.trim());
}

type Columns = { title?: number; author?: number; date?: number; rating?: number };

function headerColumns(cells: string[]): Columns | null {
  const low = cells.map((c) => c.toLowerCase());
  const at = (...words: string[]) => {
    const i = low.findIndex((c) => words.some((w) => c === w || c.startsWith(w)));
    return i >= 0 ? i : undefined;
  };
  const title = at("title", "book");
  if (title === undefined) return null;
  return {
    title,
    author: at("author", "by", "writer"),
    date: at("date", "when", "month", "met", "meeting date"),
    rating: low.findIndex((c) => /club rating|our rating|rating|stars|score/.test(c)) >= 0
      ? low.findIndex((c) => /club rating|our rating|rating|stars|score/.test(c))
      : undefined,
  };
}

function fromCells(cells: string[], cols: Columns | null): HistoryRow | null {
  if (cols && cols.title !== undefined) {
    const title = tidy(cells[cols.title] ?? "");
    if (!title) return null;
    const d = cols.date !== undefined ? findDate(cells[cols.date] ?? "") : null;
    return {
      title,
      author: cols.author !== undefined ? tidy(cells[cols.author] ?? "") || null : null,
      date: d?.date ?? null,
      precision: d?.precision ?? "none",
      rating: cols.rating !== undefined ? ratingCell(cells[cols.rating] ?? "") : null,
    };
  }
  // No header: the date cell is the one that parses as a date, the rating cell is a lone number,
  // and the first two text cells left are the title and the author.
  let date: Found | null = null;
  let rating: number | null = null;
  const text: string[] = [];
  for (const raw of cells) {
    const c = raw.trim();
    if (!c) continue;
    if (/^\d+$/.test(c) && Number(c) > 5 && Number(c) < 1900) continue; // a meeting number column
    const r = ratingCell(c);
    if (r !== null && c.length <= 12) {
      rating ??= r;
      continue;
    }
    const d = findDate(c);
    if (!date && d && d.match.length >= c.length - 3) {
      date = d;
      continue;
    }
    text.push(c);
  }
  if (!text.length) return null;
  return {
    title: tidy(text[0]),
    author: text[1] ? tidy(text[1]) || null : null,
    date: date?.date ?? null,
    precision: date?.precision ?? "none",
    rating,
  };
}

function fromLine(line: string): HistoryRow | null {
  let s = line;
  const d = findDate(s);
  if (d) s = s.replace(d.match, " ");
  const r = findRating(s);
  if (r) s = s.replace(r.match, " ");
  s = s.replace(/\(\s*\)|\[\s*\]/g, " ").replace(/[\s\-–—:;,|]+$/, "").trim();
  // "Title by Author", "Title - Author", "Title — Author"
  let title = s;
  let author: string | null = null;
  const by = /^(.*\S)\s+by\s+(.+)$/i.exec(s);
  const dash = /^(.*\S)\s+[-–—|]\s+(.+)$/.exec(s);
  if (by) [title, author] = [by[1], by[2]];
  else if (dash) [title, author] = [dash[1], dash[2]];
  title = tidy(title);
  author = author ? tidy(author.replace(/,\s*$/, "")) || null : null;
  if (!title) return null;
  return { title, author, date: d?.date ?? null, precision: d?.precision ?? "none", rating: r?.rating ?? null };
}

export type ParsedHistory = { rows: HistoryRow[]; skipped: number; reversed: boolean };

/**
 * Parses pasted text into rows, oldest first. If the dated rows run newest-first
 * (common in spreadsheets), the list is flipped; `newestFirst` forces that for
 * lists with no dates.
 */
export function parseHistory(text: string, opts: { newestFirst?: boolean } = {}): ParsedHistory {
  const lines = text
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  if (!lines.length) return { rows: [], skipped: 0, reversed: false };

  const tabbed = lines.filter((l) => l.includes("\t")).length >= Math.ceil(lines.length / 2);
  const split = (l: string) => (tabbed ? l.split("\t") : splitCsv(l));
  const firstCells = split(lines[0]);
  const csvLike = tabbed || (firstCells.length >= 2 && headerColumns(firstCells) !== null);
  const cols = csvLike ? headerColumns(firstCells) : null;
  const body = cols ? lines.slice(1) : lines;

  const rows: HistoryRow[] = [];
  let skipped = 0;
  for (const l of body) {
    const row = csvLike ? fromCells(split(l), cols) : fromLine(l);
    if (row && row.title.length >= 1 && row.title.length <= 200) rows.push({ ...row, author: row.author?.slice(0, 120) ?? null });
    else skipped++;
  }

  const dated = rows.filter((r) => r.date).map((r) => r.date as string);
  let down = 0;
  let up = 0;
  for (let i = 1; i < dated.length; i++) {
    if (dated[i] < dated[i - 1]) down++;
    else if (dated[i] > dated[i - 1]) up++;
  }
  const reversed = dated.length >= 2 ? down > up : Boolean(opts.newestFirst);
  if (reversed) rows.reverse();
  return { rows: rows.slice(0, MAX_HISTORY_ROWS), skipped: skipped + Math.max(0, rows.length - MAX_HISTORY_ROWS), reversed };
}

/**
 * Gives every row a date to sort and number by. Rows with no date get one spread
 * evenly between their dated neighbours (or the club's start and yesterday), and
 * keep precision "none" so the made-up date is never shown. Dated rows are put in
 * date order; undated ones keep their place in the list.
 */
export function placeDates(rows: HistoryRow[], founded: string | null, yesterday: string): { date: string; precision: DatePrecision }[] {
  const out = rows.map((r) => (r.date ? { date: r.date, precision: r.precision } : null));
  const toDay = (s: string) => Math.round(Date.parse(s + "T12:00:00Z") / 86400000);
  const fromDay = (n: number) => new Date(n * 86400000).toISOString().slice(0, 10);
  const firstDated = out.find(Boolean)?.date;
  let lo = founded && (!firstDated || founded < firstDated) ? toDay(founded) : firstDated ? toDay(firstDated) - 30 * rows.length : toDay(yesterday) - 30 * rows.length;
  let i = 0;
  while (i < out.length) {
    if (out[i]) {
      lo = toDay(out[i]!.date);
      i++;
      continue;
    }
    let j = i;
    while (j < out.length && !out[j]) j++;
    const hi = j < out.length ? toDay(out[j]!.date) : toDay(yesterday) + 1;
    const step = (hi - lo) / (j - i + 1);
    for (let k = i; k < j; k++) out[k] = { date: fromDay(Math.round(lo + step * (k - i + 1))), precision: "none" };
    i = j;
  }
  // Strictly increasing dates, so every meeting number has its own place in time.
  const placed = out as { date: string; precision: DatePrecision }[];
  for (let k = 1; k < placed.length; k++) {
    if (placed[k].date <= placed[k - 1].date) placed[k] = { ...placed[k], date: fromDay(toDay(placed[k - 1].date) + 1) };
  }
  return placed;
}

/** "Jun 15, 2019", "June 2019", "2019", or "" for a meeting whose date the club never recorded. */
export function meetingDateLabel(m: Pick<Meeting, "date" | "date_precision" | "date_hidden">, opts: { weekday?: boolean } = {}) {
  if (m.date_hidden) return "Members see the date";
  if (isUndated(m.date)) return "Date to be decided";
  const d = new Date(m.date + "T12:00:00Z");
  switch (m.date_precision) {
    case "none":
      return "";
    case "year":
      return String(d.getUTCFullYear());
    case "month":
      return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "long", year: "numeric" }).format(d);
    default:
      return new Intl.DateTimeFormat("en-US", {
        timeZone: "UTC",
        weekday: opts.weekday === false ? undefined : "short",
        month: "short",
        day: "numeric",
        year: "numeric",
      }).format(d);
  }
}

/** A meeting's date for visitors: never finer than the month (Jordan, 10 Dec). */
export function publicDateLabel(m: Pick<Meeting, "date" | "date_precision">) {
  return meetingDateLabel({ date: m.date, date_precision: m.date_precision === "day" ? "month" : m.date_precision });
}

/** "June 2018" for a club's founded month. */
/** When a club read a book, for "Read by …": "November 2026" from a meeting date, or just the year (Jordan, 11 Dec). */
export function readLabel(r: { year: number; date?: string }) {
  return r.date ? monthLabel(r.date) : String(r.year);
}

export function monthLabel(isoDate: string) {
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "long", year: "numeric" }).format(new Date(isoDate + "T12:00:00Z"));
}
