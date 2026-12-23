// Shared (server and browser) types and helpers for marathon invites.

import type { Audience } from "./types";
import type { OwnBook } from "./book-marathon";
import type { DayHours } from "./reading-times";

export type EventDetails = {
  /** A curated read-a-thon's id, or "own" (OWN_BOOK_ID) for a book found by search, stored in `book`. */
  marathonId: string;
  /** The searched book: title, author and pages. Its chunks and formats are worked out from the pages (bookMarathon). */
  book?: OwnBook;
  presetId: string;
  group: string; // "Provo 3rd Ward Young Men"
  host: string; // organizer's first name
  /** Who it's for, as shown on the invite: "Kids & family · Ages 10 to 15". Built from the two fields below. */
  audience: string;
  /** The same six audiences a book club picks from (/start). Missing on invites made before 10 Dec 2026. */
  audienceKind?: Audience;
  /** Ages or more detail, in the organizer's words: "Ages 12 to 17, with their dads". */
  audienceNote?: string;
  /** Candidate start dates (ISO). A two-day format runs the start date and the next day. */
  dates: string[];
  /** Each day's hours, and the reading times inside them (Jordan, 12 Dec); no reading times: the whole day. */
  days: ({ label: string } & DayHours)[];
  placeName: string;
  town: string;
  overnight: boolean;
  sleeping: string; // what's provided, what to bring, how rooms are split
  /**
   * An optional second night after the last reading day (Jordan, 12 Dec: stay over Saturday too, then church together
   * Sunday morning). Overnight read-a-thons only. Families and chaperones each say on their form whether they're staying.
   */
  secondNight?: boolean;
  /** What happens the morning after the second night, in the organizer's words: "Church together at 9:00 AM". */
  morningAfter?: string;
  chaperones: string[];
  /** How many chaperones the organizer wants in all, counting the ones listed above. Unset: no "still needed" line. */
  chaperonesNeeded?: number;
  food: string;
  cost: string;
  bring: string;
  rules: string;
  formsUrl: string; // organizer's own permission/medical form
  replyBy: string; // ISO date or ""
  note: string;
  /** The help the reply form asks for, if any (Jordan, 11 Dec: off unless the organizer opts in). Chaperones have their own sign-up. */
  askHelp?: Help[];
  /**
   * Families can't share the invite from its page (Jordan, 12 Dec: sharing is on by default; the organizer can turn
   * it off). Unset or false: the invite has a Share invite button.
   */
  sharingOff?: boolean;
  /** How times show on the invite: "5:00 PM" (12h, default) or "17:00" (24h). */
  timeFormat?: TimeFormat;
  /** Old invites only (before 11 Dec 2026): show only the month. New ones set the date or propose options instead. */
  monthOnly?: boolean;
};

export type TimeFormat = "12h" | "24h";

/** Who can find a read-a-thon: on the Read-a-thons page and map, an anonymous "Private group" dot, or nowhere public. */
export type Visibility = "listed" | "private" | "hidden";
export type Where = { visibility: Visibility; lat: number | null; lng: number | null };

export type EventPrivate = { address: string; email: string };

export type PublicEvent = {
  slug: string;
  details: EventDetails;
  finalDate: string | null;
  /** Street address: only once the final date is set. */
  address: string | null;
  createdAt: string;
  /** How many replies offered to chaperone (on site or overnight). */
  chaperoneSignups?: number;
  /**
   * Who's replied, as the invite shows it (Jordan, 12 Dec: "I want people to know which families, kids, chaperones
   * have signed up"). The replier's first name, a count of kids and date answers only: never kids' names (Jordan, 22 Dec),
   * contact details, notes or food needs.
   */
  roster?: RosterEntry[];
};

export type RosterEntry = {
  /** The replier's first name. */
  name: string;
  /** How many kids are coming (a family RSVP). Never their names. */
  kids: number;
  chaperone: boolean;
  secondNight: boolean;
  dates: Record<string, Answer>;
};

/** "Sarah Jones" → "Sarah": the invite shows first names only. */
export function firstName(name: string) {
  return name.trim().split(/\s+/)[0] ?? "";
}

/** The helps that count as signing up to chaperone. */
export const CHAPERONE_HELPS = ["chaperone", "overnight"] as const;

/** Chaperones still wanted: the organizer's number, less the ones they listed and the families who signed up. */
export function chaperonesStillNeeded(d: Pick<EventDetails, "chaperonesNeeded" | "chaperones">, signups = 0) {
  return d.chaperonesNeeded ? Math.max(0, d.chaperonesNeeded - d.chaperones.length - signups) : 0;
}

export type Answer = "yes" | "maybe" | "no";
export const HELPS = [
  ["chaperone", "Chaperone (an adult on site)"],
  ["overnight", "Stay overnight as a chaperone"],
  ["food", "Bring food"],
  ["drive", "Drive"],
  ["setup", "Set up or clean up"],
  ["secondNight", "Staying the second night"],
] as const;
export type Help = (typeof HELPS)[number][0];
/** The help an organizer can choose to ask families for on the reply form. */
export const ASKABLE_HELPS = HELPS.filter(([id]) => id !== "chaperone" && id !== "overnight" && id !== "secondNight");

/** How many calendar days an invite spans: the reading days, plus the morning after an optional second night. */
export function eventSpan(d: Pick<EventDetails, "days" | "secondNight">) {
  return Math.max(1, d.days?.length ?? 1) + (d.secondNight ? 1 : 0);
}

export type Response = {
  id: string;
  name: string;
  contact: string;
  adults: number;
  /** How many kids are coming. */
  kids: number;
  dates: Record<string, Answer>;
  helps: Help[];
  foodNeeds: string | null;
  note: string | null;
  createdAt: string;
};

/** House rules for the demo invite on /read-a-thons, and the example under the empty field. Never prefilled. */
export const SAMPLE_RULES = "Phones go in a bin at the door. One voice at a time. Snacks and water out the whole time.";

/** "Kids & family · Ages 10 to 15": what the invite shows for who it's for. */
export function audienceText(label: string | undefined, note: string) {
  return [label, note].filter(Boolean).join(" · ");
}

export function fmtDate(iso: string, opts: Intl.DateTimeFormatOptions = { weekday: "long", month: "long", day: "numeric" }) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", { ...opts, timeZone: "UTC" });
}

export function nextDay(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
}

/** "Friday, January 1, and Saturday, January 2" for a two-day format; "January 2027" when only the month is settled. */
export function dateLabel(iso: string, days: number, monthOnly = false) {
  if (monthOnly) return fmtDate(iso, { month: "long", year: "numeric" });
  if (days < 2) return fmtDate(iso, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
  let last = iso;
  for (let i = 1; i < days; i++) last = nextDay(last);
  const end = fmtDate(last, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
  return days === 2 ? `${fmtDate(iso)} and ${end}` : `${fmtDate(iso)} to ${end}`;
}

/**
 * The compact form for a list of date options (Jordan, 12 Dec: the long form was too big and wordy on a phone):
 * "Fri, Jan 1 – Sun, Jan 3", "Sat, Jan 2" for one day, "January 2027" when only the month is settled.
 */
export function shortDateLabel(iso: string, days: number, monthOnly = false) {
  if (monthOnly) return fmtDate(iso, { month: "long", year: "numeric" });
  const short: Intl.DateTimeFormatOptions = { weekday: "short", month: "short", day: "numeric" };
  if (days < 2) return fmtDate(iso, short);
  let last = iso;
  for (let i = 1; i < days; i++) last = nextDay(last);
  return `${fmtDate(iso, short)} – ${fmtDate(last, short)}`;
}

/** What every read-a-thon is called (Jordan, 11 Dec): "The Book of Mormon Read-a-thon". */
export function eventTitle(bookTitle: string) {
  return `${bookTitle} Read-a-thon`;
}

/**
 * The day names on an invite: "Day 1", "Day 2" while the date is still being picked, then the real weekdays from the
 * set date ("Friday", "Saturday"). A one-day read-a-thon keeps "The day" until then.
 */
export function dayLabels(n: number, finalDate: string | null) {
  return Array.from({ length: n }, (_, i) => {
    if (finalDate) {
      let x = finalDate;
      for (let k = 0; k < i; k++) x = nextDay(x);
      return fmtDate(x, { weekday: "long" });
    }
    return n === 1 ? "The day" : `Day ${i + 1}`;
  });
}
