import type { Audience, ChapterWithMeetings } from "./types";
import { UNDATED, todayISO } from "./dates";
import { OPEN_CLUBS } from "./site";

/** Who a club is for. The order is the order shown on /start. */
export const AUDIENCES: { id: Audience; label: string; blurb: string; kids: boolean }[] = [
  { id: "adults", label: "Adults", blurb: "Grown-ups reading for themselves", kids: false },
  { id: "parents", label: "Parents", blurb: "Moms and dads reading together", kids: false },
  { id: "dads", label: "Dads", blurb: "Fathers reading together", kids: false },
  { id: "moms", label: "Moms", blurb: "Mothers reading together", kids: false },
  { id: "kids", label: "Kids", blurb: "Kids read, a parent runs it", kids: true },
  { id: "family", label: "Kids & family", blurb: "Parents and kids read the same book", kids: true },
];

export const AUDIENCE_LABEL: Record<Audience, string> = Object.fromEntries(
  AUDIENCES.map((a) => [a.id, a.label]),
) as Record<Audience, string>;

export function isAudience(v: unknown): v is Audience {
  return AUDIENCES.some((a) => a.id === v);
}

export function isKidsClub(a: Audience) {
  return a === "kids" || a === "family";
}

/** "Provo, Utah" -> "Provo" */
export function cityOf(town: string) {
  return town.split(",")[0].trim();
}

/**
 * Just the place's name, for a line that has the address under it: "Startup Building, Provo, Utah" ->
 * "Startup Building". The city and state belong on the address line (Jordan, 10 Dec). Drops trailing
 * parts that repeat the club's town ("Provo", "Utah") or are a two-letter state ("UT").
 */
export function placeName(place: string, town: string | null) {
  const townParts = new Set((town ?? "").split(",").map((x) => x.trim().toLowerCase()).filter(Boolean));
  const parts = place.split(",").map((x) => x.trim());
  while (parts.length > 1 && (townParts.has(parts[parts.length - 1].toLowerCase()) || /^[A-Z]{2}$/.test(parts[parts.length - 1]))) parts.pop();
  return parts.join(", ");
}

/**
 * The name we suggest. The town shows under the name on the club page, so it isn't repeated in it
 * (Jordan, 10 Dec: "Dad Book Club", not "Dad Book Club, Provo"). Virtual clubs with no town are named
 * for meeting virtually: "Virtual Dad Book Club". A general club has nothing else to go by, so it takes its town.
 */
export function suggestName(audience: Audience, town: string, virtual = false) {
  const kind = { adults: "", parents: "Parents ", dads: "Dad ", moms: "Mom ", kids: "Kids ", family: "Family " }[audience];
  if (virtual && !town.trim()) return `Virtual ${kind}Book Club`;
  if (audience === "adults") return `${cityOf(town)} Book Club`;
  return `${kind}Book Club`;
}

export function slugify(s: string) {
  return s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
}

/** Starting points for a club's book criteria. Organizers tick, edit or add their own. */
export const CRITERIA_SUGGESTIONS: Record<Audience, string[]> = {
  adults: [
    "Worth discussing: a book that raises real questions",
    "Fiction and nonfiction both welcome",
    "Under 400 pages, or about 12 hours on audio",
    "No how-to or productivity self-help",
    "Classics welcome",
  ],
  parents: [
    "Ties back to parenting, family or the life of the mind",
    "Readable in a busy month",
    "Fiction and nonfiction both welcome",
    "No how-to or productivity self-help",
    "Classics welcome",
  ],
  dads: [
    "Ties back to fatherhood or manhood",
    "On Audible, 5 to 18 hours long",
    "Fiction welcome",
    "No how-to or productivity self-help",
    "Partisan books welcome if they are the most rigorous of their kind, with balance across camps",
  ],
  moms: [
    "Ties back to motherhood, family or the life of the mind",
    "Readable in a busy month",
    "Fiction and nonfiction both welcome",
    "No how-to or productivity self-help",
    "Classics welcome",
  ],
  kids: [
    "Right for the youngest reader in the club",
    "A story with a hero worth admiring",
    "Finishable in three to four weeks",
    "Classics first",
    "Available at the library",
  ],
  family: [
    "Good to read aloud together",
    "Enjoyable for both kids and grown-ups",
    "Right for the youngest reader in the club",
    "Classics first",
    "Available at the library",
  ],
};

export const FORMAT_DEFAULTS: Record<Audience, string[]> = {
  adults: [
    "Each person in turn rates the book from 1 to 5 and makes their points while the others chime in",
    "Go round until everyone is done",
    "Together, pick the next book and date. No vote needed",
    "Fill in the record on our phones before we leave",
  ],
  parents: [
    "Each of us in turn rates the book from 1 to 5 and makes our points while the others chime in",
    "Go round until everyone is done",
    "Together we pick the next book and date, no vote",
    "Fill in the record before we sign off",
  ],
  dads: [
    "Each of us in turn rates the book from 1 to 5 and makes his own points while the others chime in",
    "Go round until everyone is done",
    "Together we pick the next book and date, no vote",
    "Fill in the record before we leave",
  ],
  moms: [
    "Each of us in turn rates the book from 1 to 5 and makes her own points while the others chime in",
    "Go round until everyone is done",
    "Together we pick the next book and date, no vote",
    "Fill in the record before we leave",
  ],
  kids: [
    "Snack first, then sit in a circle",
    "Each kid in turn rates the book from 1 to 5 and says one favorite part",
    "The parent host asks two or three questions about the story",
    "Together, pick the next book and date",
    "A parent fills in the record before everyone leaves",
  ],
  family: [
    "Each person, kids first, rates the book from 1 to 5 and says one thing they noticed",
    "Grown-ups ask one question each, kids answer first",
    "Together, pick the next book and date",
    "Fill in the record before everyone leaves",
  ],
};

export const WEEKDAYS = ["Sundays", "Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays"];

export const FREQUENCIES = [
  { id: "weekly", label: "Every week", weeks: 1 },
  { id: "every2", label: "Every two weeks", weeks: 2 },
  { id: "every3", label: "Every three weeks", weeks: 3 },
  { id: "monthly", label: "About once a month", weeks: 4 },
] as const;

/** Clubs that haven't said otherwise meet monthly. */
export const DEFAULT_FREQUENCY = FREQUENCIES[3];

/** "19:30" -> "7:30 PM" */
/** "19:30" -> "7:30 PM", or kept as "19:30" for a club on the 24-hour clock. */
export function formatTime(hhmm: string, format: "12h" | "24h" = "12h") {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm);
  if (!m) return hhmm;
  const h = Number(m[1]);
  const min = m[2];
  if (format === "24h") return `${String(h).padStart(2, "0")}:${min}`;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}${min === "00" ? "" : `:${min}`} ${h < 12 ? "AM" : "PM"}`;
}

/** "8 PM", "7:30 PM" or "19:30" -> "20:00" / "19:30" / "19:30" (for calendar files and forms). */
export function parseTime(t: string | null): string | null {
  if (!t) return null;
  const h24 = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(t.trim());
  if (h24) return `${h24[1].padStart(2, "0")}:${h24[2]}`;
  const m = /^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/i.exec(t.trim());
  if (!m) return null;
  let h = Number(m[1]) % 12;
  if (m[3].toUpperCase() === "PM") h += 12;
  return `${String(h).padStart(2, "0")}:${m[2] ?? "00"}`;
}

export function scheduleText(weekday: number, time: string, freq: string, format: "12h" | "24h" = "12h") {
  const f = FREQUENCIES.find((x) => x.id === freq) ?? DEFAULT_FREQUENCY;
  return `${WEEKDAYS[weekday]} at ${formatTime(time, format)}, ${f.label.charAt(0).toLowerCase()}${f.label.slice(1)}`;
}

/**
 * What visitors see of a club: its city and the month of each meeting, never the venue, address,
 * schedule or meeting times (Jordan, 10 Dec: "Don't publish the location and time of book clubs on
 * the site other than month and city"). Members see everything. Dates keep their real value for
 * ordering; only how precisely they're shown changes.
 */
/**
 * The organizer said no meeting is planned (Jordan, 16 Dec) and nothing is on the calendar: show that, not a next
 * meeting or a prompt to add one. An upcoming meeting always wins, so the mark can never hide one.
 */
export function nothingPlanned(c: { no_meeting_planned?: boolean; meetings: { date: string }[] }, today: string) {
  return Boolean(c.no_meeting_planned) && !c.meetings.some((m) => m.date >= today);
}

export function publicClub<C extends ChapterWithMeetings>(c: C): C {
  const hidden = hidesWhere(c);
  const today = todayISO();
  return {
    ...c,
    place: null,
    schedule: null,
    meeting_time: null,
    ...(hidden ? { town: null, time_zone: null } : {}),
    meetings: c.meetings.map((m) => ({
      ...m,
      ...(hidden && m.date >= today
        ? { date: UNDATED, date_precision: "none" as const, date_hidden: true }
        : { date_precision: m.date_precision === "day" ? ("month" as const) : m.date_precision }),
      notes: m.notes ? { ...m.notes, next_date: null } : m.notes,
    })),
  };
}

/**
 * Kids' and family clubs start with where and when they meet hidden from visitors (Jordan, 22 Dec): no city, no pin on
 * the map and no date for what's coming up, until the organizer switches it on in Edit club. Books already read keep
 * their month.
 */
export function hidesWhere(c: { audience: Audience; shows_where?: boolean | null }) {
  return isKidsClub(c.audience) && !c.shows_where;
}

/**
 * A club for the pages every visitor shares. A kids' or family club comes as visitors see it, so its day and time never
 * go out, even with the city switched on; any other club comes as it is.
 */
export function forEveryone<C extends ChapterWithMeetings>(c: C): C {
  return isKidsClub(c.audience) ? publicClub(c) : c;
}

/** Stands where the city would, for visitors to a club that hides it. */
export const MEMBERS_SEE_WHERE = "Members see where and when we meet";

/** A club's public one-line description: who it's for and its town. */
export function publicWhere(c: { virtual: boolean; town: string | null; audience: Audience; shows_where?: boolean | null }) {
  const town = hidesWhere(c) ? null : c.town;
  return c.virtual ? `Meets virtually${town ? `, from ${town}` : ""}` : town;
}

/**
 * Taking new members (Jordan, 12 Dec): the organizer switched it on, or it's a club every account is invited to.
 * Anyone with an account can then join from the club page (Join and RSVP), no invite link needed.
 */
export function takesNewMembers(c: { slug: string; open_join?: boolean | null }) {
  return Boolean(c.open_join) || OPEN_CLUBS.includes(c.slug);
}

/**
 * The next session a new member can say they're coming to: one with a set day, or one planned for a month
 * (21st Century Parenting sets the day later, Jordan, 12 Dec). A month's session counts all through that month.
 */
/** Only a session with a set day takes RSVPs; one planned for a month is "date pending" (Jordan, 12 Dec). */
export function rsvpable(m: { date_precision: string } | null | undefined) {
  return m?.date_precision === "day";
}

export function nextSession<M extends { date: string; date_precision: string }>(meetings: M[], today: string) {
  return (
    meetings.find((m) =>
      m.date_precision === "day" ? m.date >= today : m.date_precision === "month" && m.date.slice(0, 7) >= today.slice(0, 7),
    ) ?? null
  );
}
