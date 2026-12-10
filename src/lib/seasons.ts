/** Month and day each season or holiday peaks. The Seasonal shelf and the /read-a-thons demo start with whichever comes next. */
export const SEASON_AT: Record<string, [number, number]> = {
  "New Year's Eve": [12, 31],
  "Black History Month": [2, 1],
  "Valentine's Day": [2, 14],
  Spring: [3, 20],
  Easter: [4, 5],
  "Fourth of July": [7, 4],
  Summer: [6, 21],
  Halloween: [10, 31],
  "Veterans Day": [11, 11],
  Thanksgiving: [11, 26],
  Christmas: [12, 25],
};

const DAY = 864e5;
const utcDay = (d: Date) => Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());

/** The next time the season comes round, today included (UTC midnight, in ms). */
export function nextSeasonDay(season: string | undefined, now: Date) {
  const [m, d] = SEASON_AT[season ?? ""] ?? [12, 31];
  const today = utcDay(now);
  const t = Date.UTC(now.getUTCFullYear(), m - 1, d);
  return t >= today ? t : Date.UTC(now.getUTCFullYear() + 1, m - 1, d);
}

export function daysUntil(season: string | undefined, now: Date) {
  return (nextSeasonDay(season, now) - utcDay(now)) / DAY;
}

/** Seasons that last a while, so a read-a-thon belongs inside them. The rest are one-day holidays, read in the run-up. */
const PERIODS = new Set(["Black History Month", "Spring", "Summer"]);

/**
 * `n` Saturdays (ISO dates, earliest first) to offer as date options for a seasonal read-a-thon: the last ones before
 * a holiday, so none falls after it, or the first ones of a season like Summer.
 */
export function seasonSaturdays(season: string | undefined, now: Date, n = 3) {
  const day = nextSeasonDay(season, now);
  const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
  if (season && PERIODS.has(season)) {
    let t = day;
    while (new Date(t).getUTCDay() !== 6) t += DAY;
    return Array.from({ length: n }, (_, i) => iso(t + i * 7 * DAY));
  }
  let t = day - DAY;
  while (new Date(t).getUTCDay() !== 6) t -= DAY;
  return Array.from({ length: n }, (_, i) => iso(t - (n - 1 - i) * 7 * DAY));
}
