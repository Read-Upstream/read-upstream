export type Audience = "adults" | "parents" | "dads" | "moms" | "kids" | "family";

export type Chapter = {
  id: string;
  slug: string;
  name: string;
  audience: Audience;
  town: string | null;
  ages: string | null; // kids clubs: "Ages 8 to 12"
  about: string | null;
  place: string | null;
  schedule: string | null;
  meeting_time: string | null; // "8 PM"
  criteria: string[];
  format: string[];
  founded: string | null; // YYYY-MM-01: the month an existing club started meeting
  /** Meets virtually, by video call, instead of in person. The link itself is members-only. */
  virtual: boolean;
  /** IANA zone, e.g. "America/Denver". Virtual clubs: meeting times are in this zone. */
  time_zone: string | null;
  /** Anyone can leave their email on the club page to hear when it starts or to join. */
  open_signup: boolean;
  /** Taking new members: anyone with an account can join from the club page, no invite link needed (0044). */
  open_join: boolean;
  /** Come even if you didn't finish the book; spoilers are allowed (0051). */
  spoilers_ok?: boolean;
  /** The organizer marked that no meeting is planned (0052). Only counts while nothing is on the calendar: see nothingPlanned. */
  no_meeting_planned?: boolean;
  /** Kids' and family clubs: the organizer shows visitors the city and meeting months (0054). Off by default: see hidesWhere. */
  shows_where?: boolean;
  /** How the club's times show: "8 PM" (12h, default) or "20:00" (24h). */
  time_format: "12h" | "24h";
};

export type Results = {
  members_rated: number;
  finished_count: number;
  avg_stars: number | null; // only when finished_count >= 3 (>= 1 for an imported meeting, to the half)
};

export type Notes = {
  questions: string[];
  who_should_read: string | null;
  books_mentioned: string[];
  next_book_title: string | null;
  next_date: string | null; // YYYY-MM-DD
  updated_at?: string | null;
};

export type DatePrecision = "day" | "month" | "year" | "none";

export type Meeting = {
  id: string;
  chapter_id: string;
  number: number;
  date: string; // YYYY-MM-DD
  book_title: string | null;
  book_author: string | null;
  book_cover_url: string | null;
  /** How precise `date` is. "none": the club never recorded it; the date only keeps the order. */
  date_precision: DatePrecision;
  /** A visitor's copy of a meeting whose date only members see (clubs.ts publicClub). `date` is then a stand-in. */
  date_hidden?: boolean;
  /** The club's own rating from before it moved here, e.g. 4.5. */
  club_rating: number | null;
  /** Pasted in from the club's old list. */
  imported: boolean;
  notes: Notes | null;
  results: Results;
};

export type ChapterWithMeetings = Chapter & { meetings: Meeting[] };

export const NOTE_FIELDS = [
  "questions",
  "who_should_read",
  "books_mentioned",
  "next_book",
] as const;
export type NoteField = (typeof NOTE_FIELDS)[number];
