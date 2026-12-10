import { SITE } from "./site";

/** Today's date (YYYY-MM-DD) in Mountain time. */
export function todayISO(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: SITE.timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function parse(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12));
}

/**
 * A meeting whose date the club will decide later (many clubs pick the next date at the end of each meeting).
 * Stored as this far-future date so it always sorts last and counts as upcoming; shown as "Date to be decided".
 */
export const UNDATED = "9999-12-31";
export const isUndated = (iso: string | null | undefined) => iso === UNDATED;

export function formatDate(iso: string, opts: { weekday?: boolean; year?: boolean } = {}) {
  if (iso === UNDATED) return "Date to be decided";
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: opts.weekday === false ? undefined : "short",
    month: "short",
    day: "numeric",
    year: opts.year === false ? undefined : "numeric",
  }).format(parse(iso));
}

export function addDays(iso: string, days: number): string {
  if (iso === UNDATED) return iso;
  const d = parse(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function isValidISODate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = parse(s);
  return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}
