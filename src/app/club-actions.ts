"use server";

import { headers } from "next/headers";
import { createHash } from "crypto";
import { randomBytes } from "crypto";
import { createClub, rawChapter, removeMeeting, saveMeeting, updateClub, type ChapterPatch } from "@/lib/db";
import { organizerAccess, withExtras, type OrganizerData } from "@/lib/organizer";
import { addMember, currentPerson, getProposal, removeMember, setProposalStatus } from "@/lib/members";
import {
  CRITERIA_SUGGESTIONS,
  FORMAT_DEFAULTS,
  FREQUENCIES,
  baseSlug,
  formatTime,
  isAudience,
  isKidsClub,
  scheduleText,
  suggestName,
} from "@/lib/clubs";
import { lookupBook } from "@/lib/covers";
import { isValidISODate, todayISO } from "@/lib/dates";
import booksData from "@/data/books.json";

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

// ---------- Step 1: start a club ----------

export type StartState =
  | { status: "idle" | "error"; message: string; field?: string }
  | { status: "ok"; slug: string; key: string };

export async function startClub(_prev: StartState, form: FormData): Promise<StartState> {
  if (clean(form.get("website"), 100)) return { status: "error", message: "Something went wrong. Please try again." };

  const audience = String(form.get("audience") ?? "");
  const town = clean(form.get("town"), 80);
  const zip = clean(form.get("zip"), 5);
  const email = clean(form.get("email"), 254).toLowerCase();
  const ages = clean(form.get("ages"), 40);
  const parent = form.get("parent") === "yes";

  if (!isAudience(audience)) return { status: "error", field: "audience", message: "Choose who the club is for." };
  if (town.length < 2) return { status: "error", field: "town", message: "Add your town, like “Provo, Utah”." };
  if (zip && !/^\d{5}$/.test(zip)) return { status: "error", field: "zip", message: "Zip code should be 5 digits." };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))
    return { status: "error", field: "email", message: "Please check your email address." };
  if (isKidsClub(audience) && !parent)
    return {
      status: "error",
      field: "parent",
      message: "Clubs for kids are always run by a parent. Tick the box to confirm that's you.",
    };

  try {
    const r = await createClub({
      name: suggestName(audience, town),
      audience,
      town,
      ages: isKidsClub(audience) ? ages || null : null,
      criteria: CRITERIA_SUGGESTIONS[audience].slice(0, 3),
      format: FORMAT_DEFAULTS[audience],
      baseSlug: baseSlug(audience, town),
      zip: zip || null,
      email: email || null,
      ip_hash: await ipHash(),
    });
    if (r === "rate_limited")
      return { status: "error", message: "That's a lot of new clubs from here today. Please try again tomorrow." };
    const me = await currentPerson();
    const c = me ? await rawChapter(r.slug) : null;
    if (me && c) await addMember(c.id, me.id, "organizer");
    return { status: "ok", slug: r.slug, key: r.key };
  } catch (e) {
    console.error("startClub", e);
    return { status: "error", message: "We couldn't create your club just now. Please try again." };
  }
}

// ---------- Organizer tools ----------

type Auth = { slug: string; key: string };
type Result = { ok: true; view: OrganizerData } | { ok: false; error: string };

const NO_ACCESS = { ok: false as const, error: "That organizer link didn't work. Use the full link you saved." };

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
  if (input.about !== undefined) patch.about = clean(input.about, 280) || null;
  if (input.town !== undefined) patch.town = clean(input.town, 80) || null;
  if (input.ages !== undefined) patch.ages = isKidsClub(v.chapter.audience) ? clean(input.ages, 40) || null : null;
  if (input.weekday !== undefined || input.time !== undefined) {
    const wd = Number(input.weekday);
    const time = String(input.time ?? "");
    if (!(wd >= 0 && wd <= 6) || !/^\d{2}:\d{2}$/.test(time))
      return { ok: false, error: "Pick a day and a time." };
    const freq = FREQUENCIES.some((f) => f.id === input.freq) ? String(input.freq) : "monthly";
    patch.schedule = scheduleText(wd, time, freq);
    patch.meeting_time = formatTime(time);
  }
  if (input.criteria !== undefined) patch.criteria = cleanLines(input.criteria, 10, 200);
  if (input.format !== undefined) patch.format = cleanLines(input.format, 8, 240);
  if (input.setup_done !== undefined) patch.setup_done = Boolean(input.setup_done);
  await updateClub(v.chapter.id, patch);
  return refreshed(a);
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
  if (!isValidISODate(input.date)) return { ok: false, error: "Pick a date." };
  const prev = v.chapter.meetings.find((m) => m.number === number - 1);
  if (prev && input.date <= prev.date) return { ok: false, error: `No. ${number} has to come after No. ${number - 1}.` };
  const nextM = v.chapter.meetings.find((m) => m.number === number + 1);
  if (nextM && input.date >= nextM.date) return { ok: false, error: `No. ${number} has to come before No. ${number + 1}.` };

  const title = clean(input.title, 200);
  const author = clean(input.author, 120) || null;
  const book =
    existing && title && existing.book_title === title
      ? { book_title: existing.book_title, book_author: author ?? existing.book_author, book_cover_url: existing.book_cover_url }
      : await resolveBook(title, author);
  await saveMeeting(v.chapter.id, { number, date: input.date, ...book });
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


// ---------- Members (organizer side) ----------

export async function setWhoCanInvite(a: Auth, who: "organizers" | "members"): Promise<Result> {
  const v = await organizerAccess(a.slug, a.key);
  if (!v) return NO_ACCESS;
  await updateClub(v.chapter.id, { who_can_invite: who === "members" ? "members" : "organizers" });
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
  await removeMember(v.chapter.id, personId);
  await addMember(v.chapter.id, personId, role);
  return refreshed(a);
}

/** Make a member's proposal the next book: the first upcoming meeting without a book, or a new meeting. */
export async function pickProposal(a: Auth, proposalId: string, newDate?: string): Promise<Result> {
  const v = await organizerAccess(a.slug, a.key);
  if (!v) return NO_ACCESS;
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
    if (!newDate || !isValidISODate(newDate)) return { ok: false, error: "Pick a date for the meeting." };
    const last = ms[ms.length - 1];
    if (last && newDate <= last.date) return { ok: false, error: "Pick a date after the last meeting." };
    await saveMeeting(v.chapter.id, {
      number: (last?.number ?? 0) + 1,
      date: newDate,
      book_title: p.title,
      book_author: p.author,
      book_cover_url: p.cover_url,
    });
  }
  await setProposalStatus(p.id, "picked");
  return refreshed(a);
}

export async function dismissProposal(a: Auth, proposalId: string): Promise<Result> {
  const v = await organizerAccess(a.slug, a.key);
  if (!v) return NO_ACCESS;
  const p = await getProposal(proposalId);
  if (p && p.chapter_id === v.chapter.id) await setProposalStatus(p.id, "removed");
  return refreshed(a);
}
