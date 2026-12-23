"use server";

import { after } from "next/server";
import { autoAnnounce } from "@/lib/club-email";

import { headers } from "next/headers";
import { createHash } from "crypto";
import { randomBytes } from "crypto";
import { cancelMeetingRow, createClub, placeHistory, rawChapter, removeMeeting, renameClubAddress, saveMeeting, updateClub, type BookPicking, type ChapterPatch, type NewMeeting } from "@/lib/db";
import { MAX_HISTORY_ROWS, parseHistory, placeDates } from "@/lib/history";
import { matchBook, readPaste, type PastBookRow } from "@/lib/past-books";
import { planPastBooks } from "@/lib/past-books-plan";
import { bookByTitle, titleKey } from "@/lib/books";
import { organizerAccess, withExtras, type OrganizerData } from "@/lib/organizer";
import { cleanMix } from "@/lib/tag-list";
import { addMember, createAccount, currentPerson, getProposal, removeMember, setMemberRole, setProposalStatus, startSession } from "@/lib/members";
import {
  CRITERIA_SUGGESTIONS,
  FORMAT_DEFAULTS,
  DEFAULT_FREQUENCY,
  FREQUENCIES,
  formatTime,
  parseTime,
  isAudience,
  isKidsClub,
  scheduleText,
  suggestName,
} from "@/lib/clubs";
import { catalogCover, lookupBook } from "@/lib/covers";
import { cleanVideoUrl, isTimeZone } from "@/lib/where";
import { addSignup } from "@/lib/signups";
import { UNDATED, addDays, isUndated, isValidISODate, todayISO } from "@/lib/dates";
import booksData from "@/data/books.json";
import { clubAddress, typedAddress } from "@/lib/club-address";
import { forgetMovedClubs } from "@/lib/club-moves";
import { FIXED_ADDRESS_CLUBS } from "@/lib/site";

const clean = (v: unknown, len: number) => String(v ?? "").trim().replace(/\s+/g, " ").slice(0, len);
const cleanLines = (v: unknown, max: number, len: number) =>
  (Array.isArray(v) ? v : String(v ?? "").split("\n"))
    .map((x) => clean(x, len))
    .filter(Boolean)
    .slice(0, max);

async function ipHash() {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || "local";
  return createHash("sha256").update(ip + "read-upstream").digest("hex").slice(0, 32);
}

/** "2018-06" -> "2018-06-01"; anything else, or a month in the future, -> null. */
function monthToDate(v: string): string | null {
  if (!/^\d{4}-\d{2}$/.test(v)) return null;
  const d = `${v}-01`;
  return isValidISODate(d) && d <= todayISO() && d >= "1900-01-01" ? d : null;
}

// ---------- Step 1: start a club ----------

export type StartState =
  | { status: "idle" | "error"; message: string; field?: string }
  | { status: "ok"; slug: string };

/**
 * Starting a club ties it to an account (Jordan, 12 Dec: "Regular people will not want to deal with a key"). Signed
 * in: the club goes on that account. Signed out: the form also asks for a name and password, and we make the account
 * here. Either way the organizer gets back in by signing in, and "Forgot your password?" covers a lost password.
 */
export async function startClub(_prev: StartState, form: FormData): Promise<StartState> {
  if (clean(form.get("website"), 100)) return { status: "error", message: "Something went wrong. Please try again." };

  const audience = String(form.get("audience") ?? "");
  const town = clean(form.get("town"), 80);
  const zip = clean(form.get("zip"), 5);
  const me = await currentPerson();
  const email = me ? me.email : clean(form.get("email"), 254).toLowerCase();
  const yourName = clean(form.get("your_name"), 80);
  const password = String(form.get("password") ?? "");
  const ages = clean(form.get("ages"), 40);
  const parent = form.get("parent") === "yes";
  const existing = form.get("kind") === "existing";
  const name = clean(form.get("name"), 80);
  const founded = monthToDate(clean(form.get("founded"), 7));
  const virtual = form.get("meets") === "virtual";
  const tz = clean(form.get("tz"), 64);

  if (!isAudience(audience)) return { status: "error", field: "audience", message: "Choose who the club is for." };
  if (existing && name.length < 3) return { status: "error", field: "name", message: "Add your club's name, as you call it." };
  // Virtual clubs can be from anywhere; the town is optional.
  if (!virtual && town.length < 2) return { status: "error", field: "town", message: "Add your city and state." };
  if (zip && !/^\d{5}$/.test(zip)) return { status: "error", field: "zip", message: "Zip code should be 5 digits." };
  if (!me) {
    if (yourName.length < 1) return { status: "error", field: "your_name", message: "Add your name. Your members will see it." };
    if (!email) return { status: "error", field: "email", message: "Add your email. It's how you sign in to run your club." };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))
      return { status: "error", field: "email", message: "Please check your email address." };
    if (password.length < 8) return { status: "error", field: "password", message: "Use at least 8 characters." };
    if (password.length > 200) return { status: "error", field: "password", message: "That password is too long." };
    if (form.get("adult") !== "yes")
      return { status: "error", field: "adult", message: "Clubs are run by grown-ups. Tick the box to confirm you're 18 or older." };
  }
  if (isKidsClub(audience) && !parent)
    return {
      status: "error",
      field: "parent",
      message: "Clubs for kids are always run by a parent. Tick the box to confirm that's you.",
    };

  let organizer = me;
  if (!organizer) {
    try {
      const p = await createAccount(yourName, email, password);
      if (p === "exists")
        return { status: "error", field: "email", message: "There's already an account with that email. Sign in first, then start your club." };
      await startSession(p.id);
      organizer = p;
    } catch (e) {
      console.error("startClub account", e);
      return { status: "error", message: "We couldn't create your account just now. Please try again." };
    }
  }

  // A new club gets a suggested name, unless the link that opened the form brought one (docs/api.md).
  const clubName = existing || name.length > 2 ? name : suggestName(audience, town, virtual);
  try {
    const r = await createClub({
      name: clubName,
      audience,
      town: town || null,
      virtual,
      time_zone: virtual && isTimeZone(tz) ? tz : null,
      ages: isKidsClub(audience) ? ages || null : null,
      // A club that already meets has its own ways; it can add them later instead of inheriting ours.
      criteria: existing ? [] : CRITERIA_SUGGESTIONS[audience].slice(0, 3),
      format: existing ? [] : FORMAT_DEFAULTS[audience],
      founded: existing ? founded : null,
      existing,
      // A kids' or family club starts with its city hidden, so its web address leaves the city out too.
      baseSlug: clubAddress(clubName, isKidsClub(audience) ? null : town || null, virtual),
      zip: zip || null,
      email,
      ip_hash: await ipHash(),
    });
    if (r === "rate_limited")
      return { status: "error", message: "That's a lot of new clubs from here today. Please try again tomorrow." };
    const c = await rawChapter(r.slug);
    if (c) await addMember(c.id, organizer.id, "organizer");
    return { status: "ok", slug: r.slug };
  } catch (e) {
    console.error("startClub", e);
    return { status: "error", message: "We couldn't create your club just now. Please try again." };
  }
}

// ---------- Open sign-up ----------

export type SignupState = { status: "idle" | "ok" | "error"; message: string };

/** Someone leaves their email on a club page that takes sign-ups. */
export async function signUpForClub(slug: string, _prev: SignupState, form: FormData): Promise<SignupState> {
  if (clean(form.get("website"), 100)) return { status: "error", message: "Something went wrong. Please try again." };
  const email = clean(form.get("email"), 254).toLowerCase();
  const name = clean(form.get("name"), 80) || null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { status: "error", message: "Please check your email address." };
  const c = await rawChapter(slug);
  if (!c || !c.open_signup) return { status: "error", message: "This club isn't taking sign-ups right now." };
  try {
    const r = await addSignup(c.id, { email, name, ip_hash: await ipHash() });
    if (r === "rate_limited") return { status: "error", message: "That's a lot of sign-ups from here. Please try again later." };
    return { status: "ok", message: r === "duplicate" ? "You're already on the list." : "You're on the list." };
  } catch (e) {
    console.error("signUpForClub", e);
    return { status: "error", message: "We couldn't save that just now. Please try again." };
  }
}

// ---------- Organizer tools ----------

type Auth = { slug: string; key: string };
type Result = { ok: true; view: OrganizerData } | { ok: false; error: string };

const NO_ACCESS = { ok: false as const, error: "Sign in as one of this club's organizers to make changes." };

// No revalidatePath: club pages render fresh on every request (force-dynamic), and a
// revalidate would refresh, and reset, the organizer page mid-setup.
async function refreshed(a: Auth): Promise<Result> {
  const view = await organizerAccess(a.slug, a.key);
  return view ? { ok: true, view: await withExtras(view) } : NO_ACCESS;
}

export async function getOrganizer(a: Auth): Promise<Result> {
  return refreshed(a);
}

export type DetailsInput = {
  name?: string;
  place?: string;
  about?: string;
  ages?: string;
  town?: string;
  weekday?: number;
  time?: string; // "19:30"
  freq?: string;
  criteria?: string[];
  format?: string[];
  setup_done?: boolean;
  founded?: string; // "2018-06", or "" to clear
  listed?: boolean;
  /** No set day or time: the schedule is just how often ("About once a month"). */
  noTime?: boolean;
  /** Meets virtually instead of in person. */
  virtual?: boolean;
  /** Virtual clubs: the video call link (required) and time zone. */
  video_url?: string;
  time_zone?: string;
  /** Anyone can leave their email on the club page. */
  open_signup?: boolean;
  /** Show times as "8 PM" or "20:00". */
  time_format?: "12h" | "24h";
  /** Street address, members only. Required for in-person clubs. */
  address?: { address: string; lat: number | null; lng: number | null; town?: string | null };
  /** The club's web address, /c/<slug>. The old one keeps redirecting. */
  slug?: string;
};

export async function saveDetails(a: Auth, input: DetailsInput): Promise<Result> {
  const v = await organizerAccess(a.slug, a.key);
  if (!v) return NO_ACCESS;
  const patch: ChapterPatch = {};
  if (input.name !== undefined) {
    const name = clean(input.name, 80);
    if (name.length < 3) return { ok: false, error: "Give your club a name (at least 3 letters)." };
    patch.name = name;
  }
  if (input.place !== undefined) patch.place = clean(input.place, 120) || null;
  const virtual = input.virtual ?? v.chapter.virtual;
  if (input.virtual !== undefined) patch.virtual = Boolean(input.virtual);
  if (virtual) {
    // A virtual club always has a link members can click.
    if (input.video_url !== undefined || input.virtual) {
      const url = cleanVideoUrl(input.video_url ?? v.videoUrl);
      if (!url) return { ok: false, error: "Add your video call link, like https://zoom.us/j/123456789 or https://meet.google.com/abc-defg-hij." };
      patch.video_url = url;
    }
    if (input.time_zone !== undefined) {
      if (!isTimeZone(input.time_zone)) return { ok: false, error: "Choose your club's time zone." };
      patch.time_zone = input.time_zone;
    }
    // A club is in person or virtual, never both: no place for a virtual club.
    if (input.virtual) Object.assign(patch, { place: null, address: null, lat: null, lng: null });
  } else if (input.virtual === false) {
    patch.video_url = null;
  }
  if (input.about !== undefined) patch.about = clean(input.about, 280) || null;
  if (input.town !== undefined) patch.town = clean(input.town, 80) || null;
  if (input.ages !== undefined) patch.ages = isKidsClub(v.chapter.audience) ? clean(input.ages, 40) || null : null;
  const tf = input.time_format === "24h" || input.time_format === "12h" ? input.time_format : v.chapter.time_format;
  if (tf !== v.chapter.time_format) {
    patch.time_format = tf;
    // Re-write the stored time in the new style, even if the day and time didn't change.
    const was = parseTime(v.chapter.meeting_time);
    if (was && input.weekday === undefined && input.time === undefined && !input.noTime) {
      patch.meeting_time = formatTime(was, tf);
      if (v.chapter.schedule && v.chapter.meeting_time) patch.schedule = v.chapter.schedule.replace(v.chapter.meeting_time, patch.meeting_time);
    }
  }
  if (input.noTime) {
    const f = FREQUENCIES.find((x) => x.id === input.freq) ?? DEFAULT_FREQUENCY;
    patch.schedule = f.label;
    patch.meeting_time = null;
  } else if (input.weekday !== undefined || input.time !== undefined) {
    const wd = Number(input.weekday);
    const time = String(input.time ?? "");
    if (!(wd >= 0 && wd <= 6) || !/^\d{2}:\d{2}$/.test(time))
      return { ok: false, error: "Pick a day and a time." };
    const freq = FREQUENCIES.some((f) => f.id === input.freq) ? String(input.freq) : "monthly";
    patch.schedule = scheduleText(wd, time, freq, tf);
    patch.meeting_time = formatTime(time, tf);
  }
  if (input.criteria !== undefined) patch.criteria = cleanLines(input.criteria, 10, 200);
  if (input.format !== undefined) patch.format = cleanLines(input.format, 8, 240);
  if (input.listed !== undefined) patch.listed = Boolean(input.listed);
  if (input.open_signup !== undefined) patch.open_signup = Boolean(input.open_signup);
  if (input.founded !== undefined) patch.founded = monthToDate(clean(input.founded, 7));
  if (input.setup_done !== undefined) patch.setup_done = Boolean(input.setup_done);
  if (input.address !== undefined && !virtual) {
    const address = clean(input.address.address ?? "", 300);
    if (!address && !virtual) return { ok: false, error: "Add the address where you meet. Only members see it." };
    const num = (n: unknown) => (typeof n === "number" && Number.isFinite(n) ? n : null);
    patch.address = address || null;
    // Coordinates come with an address picked from the list. A typed-in address keeps the old pin.
    const lat = num(input.address.lat);
    const lng = num(input.address.lng);
    if (address && lat != null && lng != null && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
      patch.lat = lat;
      patch.lng = lng;
    }
    const town = clean(input.address.town ?? "", 80);
    if (town && !v.chapter.town && patch.town == null) patch.town = town;
  }
  let slug = v.chapter.slug;
  if (input.slug !== undefined) {
    const t = typedAddress(input.slug);
    if (!t.ok) return t;
    if (t.slug !== slug) {
      if (FIXED_ADDRESS_CLUBS.includes(slug))
        return { ok: false, error: "This club's web address is built into the site, so it can't be changed here. Ask Jordan." };
      if ((await renameClubAddress(v.chapter.id, t.slug)) === "taken")
        return { ok: false, error: `Another club has /c/${t.slug}. Try adding your city or a word of your own.` };
      forgetMovedClubs();
      slug = t.slug;
    }
  }
  await updateClub(v.chapter.id, patch);
  return refreshed({ ...a, slug });
}

type BookRow = { t: string; a: string; c?: number; isbn?: string };
const byTitle = new Map((booksData.books as BookRow[]).map((b) => [b.t.toLowerCase(), b]));

async function resolveBook(title: string, author: string | null) {
  if (!title) return { book_title: null, book_author: null, book_cover_url: null };
  const known = byTitle.get(title.toLowerCase());
  if (known) {
    return {
      book_title: known.t,
      book_author: known.a || author,
      book_cover_url: known.c ? `https://covers.openlibrary.org/b/id/${known.c}-M.jpg` : null,
    };
  }
  const found = await lookupBook(author ? `${title} ${author}` : title);
  return { book_title: title, book_author: author || found.author, book_cover_url: found.cover_url };
}

export type MeetingInput = { number: number; date: string; title: string; author?: string };

export async function saveMeetingAction(a: Auth, input: MeetingInput): Promise<Result> {
  const v = await organizerAccess(a.slug, a.key);
  if (!v) return NO_ACCESS;
  const number = Math.round(Number(input.number));
  const existing = v.chapter.meetings.find((m) => m.number === number);
  const maxNumber = Math.max(0, ...v.chapter.meetings.map((m) => m.number));
  if (!(number >= 1) || (!existing && number !== maxNumber + 1)) return { ok: false, error: "Something went wrong. Please reload." };
  const nextM = v.chapter.meetings.find((m) => m.number === number + 1);
  // An empty date means the club decides it later; only the last meeting can wait for a date.
  if (!input.date) {
    if (nextM) return { ok: false, error: `No. ${number} needs a date, because No. ${number + 1} comes after it.` };
    input = { ...input, date: UNDATED };
  }
  if (!isValidISODate(input.date)) return { ok: false, error: "Pick a date." };
  const prev = v.chapter.meetings.find((m) => m.number === number - 1);
  if (prev && input.date <= prev.date) return { ok: false, error: `No. ${number} has to come after No. ${number - 1}.` };
  if (nextM && input.date >= nextM.date) return { ok: false, error: `No. ${number} has to come before No. ${number + 1}.` };

  const title = clean(input.title, 200);
  const author = clean(input.author, 120) || null;
  const book =
    existing && title && existing.book_title === title
      ? { book_title: existing.book_title, book_author: author ?? existing.book_author, book_cover_url: existing.book_cover_url }
      : await resolveBook(title, author);
  // A real date replaces a placeholder like "February 2027".
  const precision = existing?.date_precision === "month" && input.date !== existing.date ? { date_precision: "day" as const } : {};
  await saveMeeting(v.chapter.id, { number, date: input.date, ...book, ...precision });
  // A new upcoming meeting ends "No upcoming meeting planned".
  if (v.chapter.no_meeting_planned && input.date >= todayISO()) await updateClub(v.chapter.id, { no_meeting_planned: false });
  if (book.book_title && book.book_title !== existing?.book_title) after(() => autoAnnounce(v.chapter.slug).catch((e) => console.error("autoAnnounce", e)));
  return refreshed(a);
}

export type PastMeetingInput = { date: string; title: string; author?: string };

/**
 * A meeting that already happened, such as one before the club came to Read Upstream (Jordan, 10 Dec). It goes in
 * by date, so later meetings move up a number. Unlike a pasted reading list, it is a full meeting: the organizer
 * marks who came on its page, and members can rate and review it, so it counts in everyone's "meetings attended".
 */
export async function addPastMeetingAction(a: Auth, input: PastMeetingInput): Promise<Result> {
  const v = await organizerAccess(a.slug, a.key);
  if (!v) return NO_ACCESS;
  const today = todayISO();
  if (!isValidISODate(input.date)) return { ok: false, error: "Pick the date it happened." };
  if (input.date >= today) return { ok: false, error: "Pick a date before today. Add upcoming meetings with Add meeting." };
  const title = clean(input.title, 200);
  if (!title) return { ok: false, error: "Pick the book you read." };
  const ms = v.chapter.meetings;
  if (ms.some((m) => m.date === input.date)) return { ok: false, error: "There's already a meeting on that date. Edit that one instead." };
  // Its number: right after the last meeting before it. Everything after moves up one.
  const later = ms.filter((m) => m.date > input.date).sort((x, y) => x.number - y.number);
  const number = later.length ? later[0].number : Math.max(0, ...ms.map((m) => m.number)) + 1;
  const book = await resolveBook(title, clean(input.author, 120) || null);
  await placeHistory(v.chapter.id, {
    remove: [],
    rows: [{ number, date: input.date, date_precision: "day", club_rating: null, imported: false, ...book }],
    move: later.map((m) => ({ from: m.number, to: m.number + 1 })),
  });
  return refreshed(a);
}

export async function deleteMeetingAction(a: Auth, number: number): Promise<Result> {
  const v = await organizerAccess(a.slug, a.key);
  if (!v) return NO_ACCESS;
  const m = v.chapter.meetings.find((x) => x.number === number);
  const maxNumber = Math.max(0, ...v.chapter.meetings.map((x) => x.number));
  if (!m) return refreshed(a);
  if (number !== maxNumber) return { ok: false, error: "Only the last meeting on the list can be removed." };
  if (m.results.members_rated > 0 || m.notes) return { ok: false, error: "This meeting has a record, so it stays." };
  if (m.date < todayISO()) return { ok: false, error: "Past meetings stay on the record." };
  await removeMeeting(v.chapter.id, number);
  return refreshed(a);
}


// ---------- Past books (clubs that already meet) ----------

export type HistoryInput = { text: string; newestFirst?: boolean; total?: number | null };

async function mapLimit<T, R>(items: T[], limit: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (i < items.length) {
        const k = i++;
        out[k] = await fn(items[k]);
      }
    }),
  );
  return out;
}

/**
 * Saves a pasted list of past books as numbered past meetings. Pasting again
 * replaces the earlier paste (as long as none of those meetings has a record yet).
 * Upcoming meetings move up to follow the past ones.
 */
export async function importHistoryAction(a: Auth, input: HistoryInput): Promise<Result> {
  const v = await organizerAccess(a.slug, a.key);
  if (!v) return NO_ACCESS;
  const today = todayISO();
  const ms = v.chapter.meetings;
  const hasRecord = (m: (typeof ms)[number]) => m.results.members_rated > 0 || Boolean(m.notes);
  if (ms.some((m) => m.date < today && !m.imported))
    return { ok: false, error: "Your club already has past meetings here. Add more one at a time under Meetings and books." };
  const old = ms.filter((m) => m.imported);
  if (old.some(hasRecord))
    return { ok: false, error: "Some of your pasted meetings have a record now, so the list can't be replaced. Edit meetings one at a time instead." };
  const upcoming = ms.filter((m) => !m.imported && m.date >= today);
  if (upcoming.some(hasRecord)) return { ok: false, error: "Something went wrong. Please reload." };

  const text = String(input.text ?? "").slice(0, 60000);
  const parsed = parseHistory(text, { newestFirst: Boolean(input.newestFirst) });
  if (parsed.rows.length > MAX_HISTORY_ROWS) return { ok: false, error: `That's more than ${MAX_HISTORY_ROWS} books. Paste the most recent ones.` };
  const future = parsed.rows.find((r) => r.date && r.date >= today);
  if (future) return { ok: false, error: `“${future.title}” has a date that hasn't happened yet. Past books only here; add your next meeting in the next step.` };

  const yesterday = addDays(today, -1);
  const placed = placeDates(parsed.rows, v.chapter.founded, yesterday);
  if (placed.length && placed[placed.length - 1].date >= today)
    return { ok: false, error: "Too many books on the last few days. Check the dates and try again." };

  const n = parsed.rows.length;
  const total = Math.round(Number(input.total));
  const start = Number.isFinite(total) && total >= n && total <= 5000 ? total - n + 1 : 1;
  const books = await mapLimit(parsed.rows, 6, (r) => resolveBook(r.title, r.author));
  const rows: NewMeeting[] = parsed.rows.map((r, i) => ({
    number: start + i,
    date: placed[i].date,
    date_precision: placed[i].precision,
    club_rating: r.rating,
    imported: true,
    ...books[i],
  }));
  const after = start + n;
  // Upcoming meetings must come after every past one.
  if (upcoming.length && placed.length && upcoming[0].date <= placed[placed.length - 1].date)
    return { ok: false, error: "Something went wrong. Please reload." };
  await placeHistory(v.chapter.id, {
    remove: old.map((m) => m.number),
    rows,
    move: upcoming.map((m, i) => ({ from: m.number, to: after + i })),
  });
  return refreshed(a);
}

// ---------- Reading history: paste, check, save (Jordan, 11 Dec) ----------

export type PastBooksPreview = { ok: true; rows: PastBookRow[]; ai: boolean } | { ok: false; error: string };

/**
 * Reads a pasted list of past books (with Claude when it is set up), matches each title to a book, and hands the
 * rows back for the organizer to check. Nothing is saved yet.
 */
export async function previewPastBooksAction(a: Auth, text: string): Promise<PastBooksPreview> {
  const v = await organizerAccess(a.slug, a.key);
  if (!v) return NO_ACCESS;
  const paste = String(text ?? "").slice(0, 60000);
  if (!paste.trim()) return { ok: false, error: "Paste your list first." };
  const { rows, ai } = await readPaste(paste);
  if (!rows.length) return { ok: false, error: "We couldn't find any books in that. Put one book per line and try again." };
  const have = new Set(v.chapter.meetings.filter((m) => m.book_title).map((m) => titleKey(m.book_title!)));
  const matched = await mapLimit(rows, 6, (r) => matchBook(r.title, r.author));
  const seen = new Set<string>();
  return {
    ok: true,
    ai,
    rows: rows.map((r, i) => {
      const k = titleKey(matched[i].title);
      const already = have.has(k) || seen.has(k);
      seen.add(k);
      return { ...matched[i], month: r.month, year: r.year, already };
    }),
  };
}

export type PastBookSave = { title: string; author: string | null; cover: string | null; month: number; year: number };

const COVER_HOSTS = /^https:\/\/(covers\.openlibrary\.org|books\.google\.com|books\.googleusercontent\.com|[a-z0-9-]+\.supabase\.co)\//;

/**
 * Saves the checked books as past meetings, each in the month the club read it. They go in by date among the
 * meetings already here, and every meeting is numbered again in date order.
 */
export async function savePastBooksAction(a: Auth, input: PastBookSave[]): Promise<Result> {
  const v = await organizerAccess(a.slug, a.key);
  if (!v) return NO_ACCESS;
  const list = (Array.isArray(input) ? input : []).slice(0, MAX_HISTORY_ROWS);
  if (!list.length) return { ok: false, error: "Tick at least one book." };
  const books = list.map((b) => ({
    title: clean(b.title, 200),
    author: clean(b.author, 120) || null,
    cover: typeof b.cover === "string" && COVER_HOSTS.test(b.cover) ? b.cover.slice(0, 500) : null,
    month: Math.round(Number(b.month)),
    year: Math.round(Number(b.year)),
  }));
  if (books.some((b) => !b.title)) return { ok: false, error: "Every book needs a title." };
  const ms = v.chapter.meetings;
  const plan = planPastBooks(ms, books, todayISO());
  if (!plan.ok) return plan;
  const rows: NewMeeting[] = books.map((b, i) => {
    const known = bookByTitle(b.title);
    return {
      number: plan.numbers[i],
      date: plan.dates[i],
      date_precision: "month",
      club_rating: null,
      imported: true,
      book_title: b.title,
      book_author: b.author ?? known?.a ?? null,
      book_cover_url: b.cover ?? (known ? catalogCover(known) : null),
    };
  });
  await placeHistory(v.chapter.id, { remove: [], rows, move: plan.move });
  // A club that read books before the month it said it started actually started then.
  const earliest = [...plan.dates].sort()[0].slice(0, 8) + "01";
  if (!v.chapter.founded || earliest < v.chapter.founded) await updateClub(v.chapter.id, { founded: earliest });
  return refreshed(a);
}

/** Takes a book from the reading history back off, as long as nobody has recorded anything on it. */
export async function removePastBookAction(a: Auth, number: number): Promise<Result> {
  const v = await organizerAccess(a.slug, a.key);
  if (!v) return NO_ACCESS;
  const m = v.chapter.meetings.find((x) => x.number === number);
  if (!m) return refreshed(a);
  if (!m.imported || m.notes || m.results.members_rated > 0) return { ok: false, error: "This meeting has a record, so it stays." };
  const later = v.chapter.meetings.filter((x) => x.number > number).map((x) => x.number);
  await cancelMeetingRow(v.chapter.id, number, later);
  return refreshed(a);
}

// ---------- Members (organizer side) ----------

export async function setWhoCanInvite(a: Auth, who: "organizers" | "members"): Promise<Result> {
  const v = await organizerAccess(a.slug, a.key);
  if (!v) return NO_ACCESS;
  await updateClub(v.chapter.id, { who_can_invite: who === "members" ? "members" : "organizers" });
  return refreshed(a);
}

export async function setInvitePrompt(a: Auth, on: boolean): Promise<Result> {
  const v = await organizerAccess(a.slug, a.key);
  if (!v) return NO_ACCESS;
  await updateClub(v.chapter.id, { invite_prompt: Boolean(on) });
  return refreshed(a);
}

/** Taking new members (Jordan, 12 Dec): anyone with an account can join from the club page, and it's listed on Book Clubs. */
export async function setOpenJoin(a: Auth, on: boolean): Promise<Result> {
  const v = await organizerAccess(a.slug, a.key);
  if (!v) return NO_ACCESS;
  await updateClub(v.chapter.id, { open_join: Boolean(on) });
  return refreshed(a);
}

/** Kids' and family clubs (Jordan, 22 Dec): whether visitors see the city and the month of each meeting. */
export async function setShowsWhere(a: Auth, on: boolean): Promise<Result> {
  const v = await organizerAccess(a.slug, a.key);
  if (!v) return NO_ACCESS;
  await updateClub(v.chapter.id, { shows_where: Boolean(on) });
  return refreshed(a);
}

/** The featured club's announcement bar under the header, on or off. */
export async function setBannerOn(a: Auth, on: boolean): Promise<Result> {
  const v = await organizerAccess(a.slug, a.key);
  if (!v) return NO_ACCESS;
  await updateClub(v.chapter.id, { banner_on: Boolean(on) });
  return refreshed(a);
}

export async function setBookPicking(a: Auth, mode: BookPicking): Promise<Result> {
  const v = await organizerAccess(a.slug, a.key);
  if (!v) return NO_ACCESS;
  await updateClub(v.chapter.id, { book_picking: mode === "vote" || mode === "group" || mode === "turns" || mode === "wheel" ? mode : "organizer" });
  return refreshed(a);
}

/**
 * No upcoming meeting planned (Jordan, 16 Dec): the club page and My Book Clubs say so plainly instead of asking for a
 * next meeting. Only while nothing is on the calendar, so cancel or remove an upcoming meeting first.
 */
export async function setNoMeetingPlanned(a: Auth, on: boolean): Promise<Result> {
  const v = await organizerAccess(a.slug, a.key);
  if (!v) return NO_ACCESS;
  const today = todayISO();
  const ahead = v.chapter.meetings.find((m) => m.date >= today);
  if (on && ahead) return { ok: false, error: `No. ${ahead.number} is still on the calendar. Cancel or remove it first.` };
  await updateClub(v.chapter.id, { no_meeting_planned: Boolean(on) });
  return refreshed(a);
}

/** David Evans's norm (Jordan, 14 Dec): come even if you didn't finish the book; spoilers are allowed. Shown on the club page. */
export async function setSpoilersOk(a: Auth, on: boolean): Promise<Result> {
  const v = await organizerAccess(a.slug, a.key);
  if (!v) return NO_ACCESS;
  await updateClub(v.chapter.id, { spoilers_ok: Boolean(on) });
  return refreshed(a);
}

/**
 * Book picks by turns: length measured in pages or audiobook hours, the limit (null = none), whether one book may run
 * over it, and how long voting stays open when no meeting is coming.
 */
export async function setPickRules(a: Auth, rules: { measure: string; limit: number | null; rule: string; days: number }): Promise<Result> {
  const v = await organizerAccess(a.slug, a.key);
  if (!v) return NO_ACCESS;
  const measure = rules.measure === "hours" ? "hours" : "pages";
  const limit = rules.limit == null || !Number.isFinite(Number(rules.limit)) ? null : Number(rules.limit);
  if (limit != null && (limit <= 0 || limit > (measure === "pages" ? 5000 : 200)))
    return { ok: false, error: measure === "pages" ? "Choose a page limit between 1 and 5,000." : "Choose a limit between 1 and 200 hours." };
  const days = Math.round(Number(rules.days));
  if (!(days >= 1 && days <= 30)) return { ok: false, error: "Voting can stay open for 1 to 30 days." };
  await updateClub(v.chapter.id, { pick_length_rule: rules.rule === "hard" ? "hard" : "one-long", pick_measure: measure, pick_limit: limit == null ? null : measure === "pages" ? Math.round(limit) : Math.round(limit * 10) / 10, pick_days: days });
  return refreshed(a);
}

export async function setMix(a: Auth, mix: unknown): Promise<Result> {
  const v = await organizerAccess(a.slug, a.key);
  if (!v) return NO_ACCESS;
  const m = cleanMix(mix);
  if (typeof m === "string") return { ok: false, error: m };
  await updateClub(v.chapter.id, { mix: m });
  return refreshed(a);
}

export async function setProposalCap(a: Auth, cap: number | null): Promise<Result> {
  const v = await organizerAccess(a.slug, a.key);
  if (!v) return NO_ACCESS;
  const n = cap == null ? null : Math.max(1, Math.min(50, Math.round(Number(cap)) || 5));
  await updateClub(v.chapter.id, { proposal_cap: n });
  return refreshed(a);
}

export async function resetInviteLink(a: Auth): Promise<Result> {
  const v = await organizerAccess(a.slug, a.key);
  if (!v) return NO_ACCESS;
  await updateClub(v.chapter.id, { invite_code: randomBytes(6).toString("hex").slice(0, 8) });
  return refreshed(a);
}

export async function removeMemberAction(a: Auth, personId: string): Promise<Result> {
  const base = await organizerAccess(a.slug, a.key);
  if (!base) return NO_ACCESS;
  const v = await withExtras(base);
  const target = v.members.find((m) => m.id === personId);
  if (!target) return refreshed(a);
  if (target.role === "organizer" && v.members.filter((m) => m.role === "organizer").length <= 1)
    return { ok: false, error: "A club needs at least one organizer." };
  await removeMember(v.chapter.id, personId);
  return refreshed(a);
}

export async function setRole(a: Auth, personId: string, role: "organizer" | "member"): Promise<Result> {
  const base = await organizerAccess(a.slug, a.key);
  if (!base) return NO_ACCESS;
  const v = await withExtras(base);
  const target = v.members.find((m) => m.id === personId);
  if (!target) return refreshed(a);
  if (role === "member" && target.role === "organizer" && v.members.filter((m) => m.role === "organizer").length <= 1)
    return { ok: false, error: "A club needs at least one organizer." };
  await setMemberRole(v.chapter.id, personId, role);
  return refreshed(a);
}

/** Make a member's proposal the next book: the first upcoming meeting without a book, or a new meeting. */
export async function pickProposal(a: Auth, proposalId: string, newDate?: string): Promise<Result> {
  const v = await organizerAccess(a.slug, a.key);
  if (!v) return NO_ACCESS;
  if (v.bookPicking === "turns") return { ok: false, error: "Your club takes turns: the book pick's vote chooses the next book." };
  if (v.bookPicking === "wheel") return { ok: false, error: "Your club spins the wheel: whoever it lands on chooses the next book." };
  const p = await getProposal(proposalId);
  if (!p || p.chapter_id !== v.chapter.id || p.status !== "open") return refreshed(a);
  const today = todayISO();
  const ms = v.chapter.meetings;
  const open = ms.find((m) => m.date >= today && !m.book_title);
  if (open) {
    await saveMeeting(v.chapter.id, {
      number: open.number,
      date: open.date,
      book_title: p.title,
      book_author: p.author,
      book_cover_url: p.cover_url,
    });
  } else {
    const last = ms[ms.length - 1];
    if (isUndated(last?.date)) return { ok: false, error: `Set a date for No. ${last.number} first.` };
    const date = newDate || UNDATED;
    if (!isValidISODate(date)) return { ok: false, error: "Pick a date for the meeting." };
    if (last && date <= last.date) return { ok: false, error: "Pick a date after the last meeting." };
    await saveMeeting(v.chapter.id, {
      number: (last?.number ?? 0) + 1,
      date,
      book_title: p.title,
      book_author: p.author,
      book_cover_url: p.cover_url,
    });
  }
  await setProposalStatus(p.id, "picked");
  after(() => autoAnnounce(v.chapter.slug).catch((e) => console.error("autoAnnounce", e)));
  return refreshed(a);
}

export async function dismissProposal(a: Auth, proposalId: string): Promise<Result> {
  const v = await organizerAccess(a.slug, a.key);
  if (!v) return NO_ACCESS;
  const p = await getProposal(proposalId);
  if (p && p.chapter_id === v.chapter.id) await setProposalStatus(p.id, "removed");
  return refreshed(a);
}
