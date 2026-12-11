import { formatDate, isUndated } from "./dates";
import type { ChapterWithMeetings, Meeting } from "./types";

/**
 * Cancelling a meeting (Jordan, 11 Dec). The meeting comes off the calendar and later meetings move down a
 * number. Its book can carry on: to the next meeting when that one has no book yet, or, when nothing comes
 * after it, by keeping the meeting with its book and no date ("Date to be decided") so the organizer can
 * set a new one. A meeting that has already happened, or has a record, can't be cancelled.
 */
export type CancelPlan = {
  m: Meeting;
  next: Meeting | null;
  later: Meeting[];
  /** Where the book can go: the next meeting, the same meeting without a date, or nowhere. */
  bookTo: "next" | "undated" | null;
};

export function cancelPlan(c: ChapterWithMeetings, number: number, today: string): CancelPlan | { error: string } {
  const m = c.meetings.find((x) => x.number === number);
  if (!m) return { error: "That meeting isn't on the calendar any more." };
  if (m.imported || m.notes || m.results.members_rated > 0) return { error: "This meeting has a record, so it stays." };
  if (m.date < today) return { error: "This meeting has already happened." };
  const later = c.meetings.filter((x) => x.number > number).sort((a, b) => a.number - b.number);
  const next = later[0] ?? null;
  const bookTo = !m.book_title ? null : next ? (next.book_title ? null : "next") : isUndated(m.date) ? null : "undated";
  return { m, next, later, bookTo };
}

const first = (name: string) => name.trim().split(/\s+/)[0] || name;

/** The email members get, ready for the organizer to change before sending. */
export function cancelEmail(o: {
  club: string;
  m: Meeting;
  time: string | null;
  place: string | null;
  next: Meeting | null;
  keepBook: boolean;
  bookTo: CancelPlan["bookTo"];
  sender: string;
  clubUrl: string;
}): { subject: string; body: string } {
  const dated = !isUndated(o.m.date);
  const day = dated ? formatDate(o.m.date, { year: false }) : null;
  const book = o.m.book_title ? `${o.m.book_title}${o.m.book_author ? ` by ${o.m.book_author}` : ""}` : null;
  const when = day ? ` on ${day}${o.time ? `, ${o.time}` : ""}` : "";
  const where = o.place ? ` at ${o.place}` : "";
  let after = "";
  if (o.keepBook && book && o.bookTo === "next" && o.next) {
    after = isUndated(o.next.date)
      ? ` We'll still read ${book}, and I'll send the new date soon.`
      : ` We'll still read ${book}, and we'll talk about it on ${formatDate(o.next.date, { year: false })} instead.`;
  } else if (o.keepBook && book && o.bookTo === "undated") {
    after = ` We'll still read ${book}, and I'll send a new date soon.`;
  } else if (o.next && !isUndated(o.next.date)) {
    after = ` Our next meeting is ${formatDate(o.next.date, { year: false })}.`;
  }
  return {
    subject: `Cancelled: ${o.club}${day ? ` on ${day}` : ""}`,
    body: `Hi everyone,\n\nOur meeting${when}${where}${book && !after.includes(book) ? ` for ${o.m.book_title}` : ""} is cancelled.${after}\n\nSorry for the change. The club page has the latest: ${o.clubUrl}\n\n${first(o.sender)}`,
  };
}
