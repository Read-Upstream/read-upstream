/**
 * Where a club's past books go among its meetings (Jordan, 11 Dec: "just ask for the month and year that each past
 * book was read"). Each book gets a day in its month that no other meeting has, kept as month precision so only the
 * month and year ever show. Then every meeting is numbered again in date order, so a club that brings in its first
 * five years sees No. 1 at the start of its history. Pure, so scripts/check_past_books.mjs can run it.
 */

export type PastBookDate = { month: number; year: number };
export type PlannedMeetings =
  | { ok: true; dates: string[]; numbers: number[]; move: { from: number; to: number }[] }
  | { ok: false; error: string };

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const pad = (n: number) => String(n).padStart(2, "0");
export const monthName = (m: number, y: number) => `${MONTHS[m - 1]} ${y}`;

export function planPastBooks(existing: { number: number; date: string }[], adds: PastBookDate[], today: string): PlannedMeetings {
  const taken = new Set(existing.map((m) => m.date));
  const dates: string[] = [];
  for (const a of adds) {
    if (!(Number.isInteger(a.month) && a.month >= 1 && a.month <= 12 && Number.isInteger(a.year) && a.year >= 1900))
      return { ok: false, error: "Pick a month and year for every book." };
    const first = `${a.year}-${pad(a.month)}-01`;
    if (first >= today) return { ok: false, error: `${monthName(a.month, a.year)} hasn't happened yet. Past books only here.` };
    const days = new Date(Date.UTC(a.year, a.month, 0)).getUTCDate();
    let date: string | null = null;
    for (let d = 1; d <= days; d++) {
      const iso = `${a.year}-${pad(a.month)}-${pad(d)}`;
      if (iso >= today) break;
      if (!taken.has(iso)) {
        date = iso;
        break;
      }
    }
    if (!date) return { ok: false, error: `There are too many meetings in ${monthName(a.month, a.year)}. Check the months.` };
    taken.add(date);
    dates.push(date);
  }

  type Slot = { date: string; old?: number; add?: number };
  const slots: Slot[] = [
    ...existing.map((m) => ({ date: m.date, old: m.number })),
    ...dates.map((date, i) => ({ date, add: i })),
  ].sort((x, y) => (x.date < y.date ? -1 : x.date > y.date ? 1 : 0));

  // Keep the club's own count: if its first meeting here is No. 40, books read just before it are No. 39, 38...
  const firstOld = slots.findIndex((s) => s.old !== undefined);
  const start = firstOld < 0 ? 1 : Math.max(1, slots[firstOld].old! - firstOld);

  const numbers: number[] = new Array(adds.length);
  const move: { from: number; to: number }[] = [];
  slots.forEach((s, i) => {
    const n = start + i;
    if (s.add !== undefined) numbers[s.add] = n;
    else if (s.old !== n) move.push({ from: s.old!, to: n });
  });
  return { ok: true, dates, numbers, move };
}
