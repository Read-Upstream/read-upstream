// Shared (server and browser) types and helpers for marathon invites.

export type EventDetails = {
  marathonId: string;
  presetId: string;
  group: string; // "Provo 3rd Ward Young Men"
  host: string; // organizer's first name
  audience: string; // "Young men ages 12–17 and their parents"
  /** Candidate start dates (ISO). A two-day format runs the start date and the next day. */
  dates: string[];
  days: { label: string; start: string; end: string }[];
  placeName: string;
  town: string;
  overnight: boolean;
  sleeping: string; // what's provided, what to bring, how rooms are split
  chaperones: string[];
  food: string;
  cost: string;
  bring: string;
  rules: string;
  formsUrl: string; // organizer's own permission/medical form
  replyBy: string; // ISO date or ""
  note: string;
  /** How times show on the invite: "5:00 PM" (12h, default) or "17:00" (24h). */
  timeFormat?: TimeFormat;
  /** The day isn't settled yet: everywhere shows only the month ("January 2027"). */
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
};

export type Answer = "yes" | "maybe" | "no";
export const HELPS = [
  ["chaperone", "Chaperone (an adult on site)"],
  ["overnight", "Stay overnight as a chaperone"],
  ["food", "Bring food"],
  ["drive", "Drive"],
  ["setup", "Set up or clean up"],
] as const;
export type Help = (typeof HELPS)[number][0];

export type Response = {
  id: string;
  name: string;
  contact: string;
  adults: number;
  kids: { name: string; strength: number }[];
  dates: Record<string, Answer>;
  helps: Help[];
  foodNeeds: string | null;
  note: string | null;
  createdAt: string;
};

export const DEFAULT_RULES = "Phones go in a bin at the door. One voice at a time. Snacks and water out the whole time.";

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
  return `${fmtDate(iso)} and ${fmtDate(nextDay(iso), { weekday: "long", month: "long", day: "numeric", year: "numeric" })}`;
}
