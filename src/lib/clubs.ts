import type { Audience } from "./types";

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

/** Online clubs with no town are named for being online: "Online Dad Book Club". */
export function suggestName(audience: Audience, town: string, virtual = false) {
  if (virtual && !town.trim()) {
    const kind = { adults: "", parents: "Parents ", dads: "Dad ", moms: "Mom ", kids: "Kids ", family: "Family " }[audience];
    return `Online ${kind}Book Club`;
  }
  const city = cityOf(town);
  switch (audience) {
    case "parents":
      return `Parents Book Club, ${city}`;
    case "dads":
      return `Dad Book Club, ${city}`;
    case "moms":
      return `Mom Book Club, ${city}`;
    case "kids":
      return `Kids Book Club, ${city}`;
    case "family":
      return `Family Book Club, ${city}`;
    default:
      return `${city} Book Club`;
  }
}

const SLUG_WORD: Record<Audience, string> = {
  adults: "readers",
  parents: "parents",
  dads: "dads",
  moms: "moms",
  kids: "kids",
  family: "families",
};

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

export function baseSlug(audience: Audience, town: string, virtual = false) {
  const where = slugify(cityOf(town)) || (virtual ? "online" : "club");
  return `${virtual && town.trim() ? "online-" : ""}${where}-${SLUG_WORD[audience]}`;
}

/** Starting points for a club's book criteria. Organizers tick, edit or add their own. */
export const CRITERIA_SUGGESTIONS: Record<Audience, string[]> = {
  adults: [
    "Worth discussing: a book that raises real questions",
    "Fiction and nonfiction both welcome",
    "Under 400 pages, or about 12 hours on audio",
    "Outside the feed: nothing we'd see trending this week",
    "No how-to or productivity self-help",
    "Classics welcome",
  ],
  parents: [
    "Ties back to parenting, family or the life of the mind",
    "Readable in a busy month",
    "Fiction and nonfiction both welcome",
    "Outside the feed",
    "No how-to or productivity self-help",
    "Classics welcome",
  ],
  dads: [
    "Ties back to fatherhood or manhood",
    "On Audible, 5 to 18 hours long",
    "Fiction welcome",
    "Outside the feed",
    "No how-to or productivity self-help",
    "Partisan books welcome if they are the most rigorous of their kind, with balance across camps",
  ],
  moms: [
    "Ties back to motherhood, family or the life of the mind",
    "Readable in a busy month",
    "Fiction and nonfiction both welcome",
    "Outside the feed",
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
    "Each person in turn rates the book, 1 to 5 whole stars, and makes their points while the others chime in",
    "Go round until everyone is done",
    "Together, pick the next book and date. No vote needed",
    "Fill in the record on our phones before we leave",
  ],
  parents: [
    "Each of us in turn rates the book, 1 to 5 whole stars, and makes our points while the others chime in",
    "Go round until everyone is done",
    "Together we pick the next book and date, no vote",
    "Fill in the record before we sign off",
  ],
  dads: [
    "Each of us in turn rates the book, 1 to 5 whole stars, and makes his own points while the others chime in",
    "Go round until everyone is done",
    "Together we pick the next book and date, no vote",
    "Fill in the record before we leave",
  ],
  moms: [
    "Each of us in turn rates the book, 1 to 5 whole stars, and makes her own points while the others chime in",
    "Go round until everyone is done",
    "Together we pick the next book and date, no vote",
    "Fill in the record before we leave",
  ],
  kids: [
    "Snack first, then sit in a circle",
    "Each kid in turn gives the book 1 to 5 stars and says one favorite part",
    "The parent host asks two or three questions about the story",
    "Together, pick the next book and date",
    "A parent fills in the record before everyone leaves",
  ],
  family: [
    "Each person, kids first, gives the book 1 to 5 stars and says one thing they noticed",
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
