/**
 * What a read-aloud entry may hold, and how the log adds up. Pure, so scripts/check_read_alouds.mjs can test it.
 *
 * An entry is the member's own reading: a book, a day, minutes. Nothing about who listened, not even how many, so any
 * field that isn't listed here is refused, never quietly dropped (Jordan, 29 Dec 2026).
 */

export const MAX_MINUTES = 1440;
export const MAX_TITLE = 300;
export const MAX_AUTHOR = 200;

export type ReadAloudInput = { date: string; minutes: number | null; title: string; author: string | null };
type Bad = { ok: false; field: "date" | "minutes" | "book" | "fields"; message: string };
export type Checked = { ok: true; entry: ReadAloudInput } | Bad;

const bad = (field: Bad["field"], message: string): Bad => ({ ok: false, field, message });
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const only = (o: Record<string, unknown>, allowed: string[]) => Object.keys(o).every((k) => allowed.includes(k));
const tidy = (s: string) => s.trim().replace(/\s+/g, " ");

export function isDay(v: unknown): v is string {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T12:00:00Z`);
  return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

export function dayAfter(iso: string) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

/** The same day last year. Compared as text, so 29 February needs no special case. */
export const yearBefore = (iso: string) => `${String(Number(iso.slice(0, 4)) - 1).padStart(4, "0")}${iso.slice(4)}`;

/** An app's own key for an entry: it goes in the address, so plain characters only. */
export const isAppKey = (k: string) => /^[A-Za-z0-9][A-Za-z0-9._:-]{0,99}$/.test(k);

/**
 * Checks an entry. `today` is the site's date. An app can go a year back; a member filling in or correcting their own
 * log can go back further. Nobody can go more than a day ahead (a day, because the member may be in a later time zone).
 */
export function checkEntry(input: unknown, today: string, by: "app" | "member"): Checked {
  if (!isObject(input)) return bad("fields", "Send a JSON object with date, minutes and book.");
  if (!only(input, ["date", "minutes", "book"]))
    return bad("fields", "Only date, minutes and book are accepted. An entry never holds anything about who listened.");
  const { date, minutes, book } = input;
  if (!isDay(date)) return bad("date", "date must be a real day, as YYYY-MM-DD.");
  if (date > dayAfter(today)) return bad("date", "The date can't be more than one day ahead.");
  if (by === "app" && date < yearBefore(today)) return bad("date", "The date can't be more than a year ago.");
  if (date < "1900-01-01") return bad("date", "The date is too long ago.");
  if (minutes != null && (typeof minutes !== "number" || !Number.isInteger(minutes) || minutes < 1 || minutes > MAX_MINUTES))
    return bad("minutes", `Minutes must be a whole number from 1 to ${MAX_MINUTES}, or left out.`);
  if (!isObject(book)) return bad("book", "book must be an object with a title and an author.");
  if (!only(book, ["title", "author"]))
    return bad("fields", "Only title and author are accepted in book. An entry never holds anything about who listened.");
  const title = typeof book.title === "string" ? tidy(book.title) : "";
  if (!title) return bad("book", "The book needs a title.");
  if (title.length > MAX_TITLE) return bad("book", `The title can be up to ${MAX_TITLE} characters.`);
  if (book.author != null && typeof book.author !== "string") return bad("book", "author must be text, or left out.");
  const author = tidy(book.author ?? "") || null;
  if (author && author.length > MAX_AUTHOR) return bad("book", `The author can be up to ${MAX_AUTHOR} characters.`);
  return { ok: true, entry: { date, minutes: minutes ?? null, title, author } };
}

export type YearTotals = { days: number; minutes: number; books: number; untimed: number };

/** Days, minutes and different books in one year. `untimed` entries have no minutes, so the hours leave them out. */
export function yearTotals(entries: { date: string; minutes: number | null; bookKey: string }[], year: string): YearTotals {
  const mine = entries.filter((e) => e.date.slice(0, 4) === year);
  return {
    days: new Set(mine.map((e) => e.date)).size,
    minutes: mine.reduce((n, e) => n + (e.minutes ?? 0), 0),
    books: new Set(mine.map((e) => e.bookKey)).size,
    untimed: mine.filter((e) => e.minutes === null).length,
  };
}

/** 90 → "1.5": hours to one decimal, for the total. */
export const hoursOf = (minutes: number) => String(Math.round(minutes / 6) / 10);

/** 45 → "45 min", 60 → "1 hour", 135 → "2 hours 15 min". */
export function minutesText(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h ? `${h} ${h === 1 ? "hour" : "hours"}` : "", m ? `${m} min` : ""].filter(Boolean).join(" ");
}

/** The whole log as a CSV file that opens in any spreadsheet. */
export function readAloudCsv(rows: { date: string; minutes: number | null; title: string; author: string | null; app: string | null }[]) {
  const cell = (v: string | number | null) => {
    let s = v == null ? "" : String(v);
    // A title from an app that starts like a formula must open as text.
    if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [["Date", "Minutes", "Title", "Author", "Added by"], ...rows.map((r) => [r.date, r.minutes, r.title, r.author, r.app ?? "You"])];
  return `\uFEFF${lines.map((r) => r.map(cell).join(",")).join("\r\n")}\r\n`;
}
