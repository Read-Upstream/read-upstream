"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { createHash } from "crypto";
import { slugify } from "@/lib/clubs";
import { getMarathon } from "@/lib/marathons";
import { MAX_PAGES, MIN_PAGES, OWN_BOOK_ID, bookMarathon, type OwnBook } from "@/lib/book-marathon";
import { isValidISODate } from "@/lib/dates";
import { MAX_READING_TIMES, type TimeBlock, daySpan, fmtTime, hasReadingTimes, parseTime, readingMinutesOf, readingWindows, toInputTime } from "@/lib/reading-times";
import {
  addResponse,
  createEvent,
  deleteEvent,
  organizerEvent,
  peopleIn,
  removeResponse,
  updateEvent,
  type OrganizerEvent,
} from "@/lib/marathon-events";
import { trackMarathonDates, trackMarathonReply } from "@/lib/connections";
import { ASKABLE_HELPS, audienceText, HELPS, type Answer, type EventDetails, type EventPrivate, type Help, type Where } from "@/lib/marathon-event-types";
import { townPoint } from "@/lib/address";
import { AUDIENCE_LABEL, isAudience } from "@/lib/clubs";
import { currentPerson } from "@/lib/members";

const clean = (v: unknown, len: number) => String(v ?? "").trim().replace(/\s+/g, " ").slice(0, len);
const cleanBlock = (v: unknown, len: number) => String(v ?? "").replace(/\r/g, "").trim().slice(0, len);
const lines = (v: unknown, max: number, len: number) =>
  String(v ?? "")
    .split("\n")
    .map((x) => clean(x, len))
    .filter(Boolean)
    .slice(0, max);
const TIME = /^([01]\d|2[0-4]):[0-5]\d$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * The homepage and /read-a-thons list upcoming read-a-thons and are cached (60 s and 10 min). Refresh both after
 * any change to who can find one, its name, town or dates, so "Private group" is private the moment it's saved
 * (Jordan, 11 Dec: switching to Private "didn't work" because /read-a-thons kept the old listing for 10 minutes).
 */
function refreshListings() {
  revalidatePath("/");
  revalidatePath("/read-a-thons");
}

async function ipHash() {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || "local";
  return createHash("sha256").update(ip + "read-upstream").digest("hex").slice(0, 32);
}

const time = (form: FormData, k: string) => {
  const v = String(form.get(k) ?? "");
  return TIME.test(v) ? v : null;
};

/**
 * One day's hours and its reading times (Jordan, 12 Dec: a 3-hour reading time inside a longer evening). Reading
 * times must fall inside the hours; stored only when they leave part of the day for something else, so a day that
 * reads the whole time saves just as it did before.
 */
function parseDay(form: FormData, i: number, d: { label: string; start: string; end: string }): EventDetails["days"][number] | { message: string } {
  const base = {
    label: clean(form.get(`day${i}label`), 20) || d.label,
    start: time(form, `day${i}start`) ?? d.start,
    end: time(form, `day${i}end`) ?? d.end,
  };
  const blocks: TimeBlock[] = [];
  for (let j = 0; j < MAX_READING_TIMES; j++) {
    const start = time(form, `day${i}r${j}start`);
    const end = time(form, `day${i}r${j}end`);
    if (form.has(`day${i}r${j}start`) && (!start || !end)) return { message: "Add a start and end for each reading time." };
    if (start && end) blocks.push({ start, end });
  }
  if (!blocks.length) return base;
  const { s, e } = daySpan(base);
  const day = { ...base, reading: blocks };
  for (const b of blocks) {
    let a = parseTime(b.start);
    while (a < s) a += 1440;
    let z = parseTime(b.end);
    while (z <= a) z += 1440;
    if (a >= e || z > e) return { message: `Reading times must fall inside the hours, ${fmtTime(s)} to ${fmtTime(e)}.` };
  }
  if (readingMinutesOf(day) < 15) return { message: "Leave at least 15 minutes of reading time." };
  if (!hasReadingTimes(day)) return base;
  const ws = readingWindows(day);
  const otherTime = Array.from({ length: ws.length + 1 }, (_, k) => clean(form.get(`day${i}other${k}`), 60));
  return {
    ...base,
    reading: ws.map((w) => ({ start: toInputTime(w.s), end: toInputTime(w.e) })),
    ...(otherTime.some(Boolean) ? { otherTime } : {}),
  };
}

export type EventFormState = { status: "idle" | "error"; message: string; field?: string } | { status: "ok"; slug: string; key: string };

/**
 * `isNew`: the rules added on 10 Dec (who it's for, chaperones for an overnight, an email) apply to new invites. An
 * invite made before them must still save when edited, or its organizer is stuck on a form that won't take
 * their changes (Jordan, 10 Dec: "The changes I'm making ... are not saving").
 */
function parseEvent(form: FormData, isNew: boolean, accountEmail?: string): { details: EventDetails; priv: EventPrivate; setDate: string | null } | { field: string; message: string } {
  const id = String(form.get("marathonId") ?? "");
  let book: OwnBook | undefined;
  if (id === OWN_BOOK_ID) {
    const title = clean(form.get("bookTitle"), 200);
    const pages = Math.round(Number(form.get("bookPages")));
    if (!title) return { field: "marathonId", message: "Choose a book." };
    if (!Number.isFinite(pages) || pages < MIN_PAGES || pages > MAX_PAGES)
      return { field: "bookPages", message: `Add about how many pages the book has (${MIN_PAGES} to ${MAX_PAGES}).` };
    book = { title, author: clean(form.get("bookAuthor"), 100), pages };
  }
  const m = book ? bookMarathon(book) : getMarathon(id);
  if (!m) return { field: "marathonId", message: "Choose a book." };
  const preset = m.presets.find((p) => p.id === form.get("presetId")) ?? m.presets[0];
  const group = clean(form.get("group"), 80);
  const host = clean(form.get("host"), 40);
  const dates = Array.from(new Set(form.getAll("date").map((d) => String(d)).filter((d) => isValidISODate(d)))).sort().slice(0, 4);
  const days: EventDetails["days"] = [];
  for (const [i, d] of preset.days.entries()) {
    const day = parseDay(form, i, d);
    if ("message" in day) return { field: `day${i}`, message: day.message };
    days.push(day);
  }
  const formsUrl = clean(form.get("formsUrl"), 300);
  // Signed in, the form has no email field: the account's email is how we reach the organizer (Jordan, 12 Dec).
  const email = form.has("email") ? clean(form.get("email"), 254).toLowerCase() : (accountEmail ?? "");
  const replyBy = String(form.get("replyBy") ?? "");
  const rawAudience = form.get("audience");
  const audienceKind = isAudience(rawAudience) ? rawAudience : undefined;
  const audienceNote = clean(form.get("audienceNote"), 120);
  const overnight = form.get("overnight") === "yes";
  const secondNight = overnight && preset.days.length > 1 && form.get("secondNight") === "yes";
  const chaperones = lines(form.get("chaperones"), 12, 60);
  const needed = Math.round(Number(form.get("chaperonesNeeded")));
  const chaperonesNeeded = Number.isFinite(needed) && needed > 0 ? Math.min(needed, 30) : undefined;

  if (group.length < 2) return { field: "group", message: "Add your group's name, like “Maple Grove Youth Group”." };
  if (host.length < 1) return { field: "host", message: "Add the organizer's first name, so families know who to reply to." };
  if (isNew && !audienceKind) return { field: "audience", message: "Choose who it's for." };
  const dateMode = form.get("dateMode");
  if (dateMode !== "set" && dateMode !== "propose") return { field: "dates", message: "Choose whether to set the date or propose options." };
  if (dateMode === "set" && dates.length !== 1) return { field: "dates", message: "Add the date." };
  if (dateMode === "propose" && dates.length === 0) return { field: "dates", message: "Add two or three date options." };
  if (dateMode === "propose" && isNew && dates.length < 2)
    return { field: "dates", message: "Add at least two date options, or choose “Set the date and time” if you know the day." };
  if (clean(form.get("town"), 80).length < 2) return { field: "town", message: "Add the city and state." };
  if (formsUrl && !/^https:\/\/\S+$/.test(formsUrl)) return { field: "formsUrl", message: "The forms link should start with https://" };
  if (isNew && overnight && chaperones.length === 0)
    return { field: "chaperones", message: "Kids are sleeping over, so add the adults who'll be there, one per line." };
  if (isNew && !email) return { field: "email", message: "Add your email so you can get your organizer link back." };
  if (email && !EMAIL.test(email)) return { field: "email", message: "Please check your email address." };

  return {
    details: {
      marathonId: m.id,
      ...(book ? { book } : {}),
      presetId: preset.id,
      group,
      host,
      audience: audienceText(audienceKind ? AUDIENCE_LABEL[audienceKind] : undefined, audienceNote),
      audienceKind,
      audienceNote,
      dates,
      days,
      placeName: cleanBlock(form.get("placeName"), 400),
      town: clean(form.get("town"), 80),
      overnight,
      sleeping: overnight ? cleanBlock(form.get("sleeping"), 500) : "",
      ...(secondNight ? { secondNight, morningAfter: clean(form.get("morningAfter"), 160) } : {}),
      chaperones,
      ...(chaperonesNeeded ? { chaperonesNeeded } : {}),
      food: cleanBlock(form.get("food"), 400),
      cost: clean(form.get("cost"), 120),
      bring: cleanBlock(form.get("bring"), 400),
      rules: cleanBlock(form.get("rules"), 500),
      formsUrl,
      replyBy: isValidISODate(replyBy) ? replyBy : "",
      note: cleanBlock(form.get("note"), 800),
      timeFormat: form.get("timeFormat") === "24h" ? "24h" : "12h",
      ...(form.get("guestSharing") === "yes" ? {} : { sharingOff: true }),
      askHelp: form.getAll("askHelp").map(String).filter((h): h is Help => ASKABLE_HELPS.some(([id]) => id === h)),
    },
    priv: { address: clean(form.get("address"), 200), email },
    // Set outright: the date is final from the start, so the invite says "It's on" and families only RSVP.
    setDate: dateMode === "set" ? dates[0] : null,
  };
}

/** Who can find it, plus a map point for the town (best effort). */
async function whereOf(form: FormData, town: string): Promise<Where> {
  const v = String(form.get("visibility") ?? "private");
  const visibility = v === "listed" || v === "hidden" ? v : "private";
  const pt = visibility === "hidden" ? null : await townPoint(town);
  return { visibility, lat: pt?.lat ?? null, lng: pt?.lng ?? null };
}

export async function createMarathonEvent(_prev: EventFormState, form: FormData): Promise<EventFormState> {
  if (clean(form.get("website"), 100)) return { status: "error", message: "Something went wrong. Please try again." };
  const p = parseEvent(form, true, (await currentPerson())?.email);
  if ("field" in p) return { status: "error", ...p };
  const bookPart = p.details.book ? slugify(p.details.book.title).slice(0, 30) : p.details.marathonId;
  const base = `${slugify(p.details.group).slice(0, 40) || "group"}-${bookPart}`.replace(/-+$/g, "");
  const r = await createEvent({ baseSlug: base, details: p.details, priv: p.priv, finalDate: p.setDate, ipHash: await ipHash(), where: await whereOf(form, p.details.town) });
  if (r === "rate_limited") return { status: "error", message: "That's a lot of new read-a-thons from here today. Please try again tomorrow." };
  refreshListings();
  trackMarathonDates(r.slug);
  return { status: "ok", slug: r.slug, key: r.key };
}

export async function saveMarathonEvent(slug: string, key: string, form: FormData): Promise<EventFormState> {
  const before = await organizerEvent(slug, key);
  if (!before) return { status: "error", message: "That organizer link didn't work." };
  // No email field (it's on the organizer's account): keep the one on file.
  const p = parseEvent(form, false, before.priv.email || (await currentPerson())?.email);
  if ("field" in p) return { status: "error", ...p };
  // Proposing keeps a date already picked from the options, if it's still one of them. A date that was set
  // outright (one date, no options) is not a pick: switching to "propose" reopens it, so the invite and the
  // homepage listing say "Date to be picked" instead of the old date (Jordan, 11 Dec).
  const wasPicked = Boolean(before.finalDate) && before.details.dates.length > 1;
  const finalDate = p.setDate ?? (wasPicked && p.details.dates.includes(before.finalDate!) ? before.finalDate : null);
  const ok = await updateEvent(slug, key, { details: p.details, priv: p.priv, finalDate, where: await whereOf(form, p.details.town) });
  if (ok) {
    refreshListings();
    trackMarathonDates(slug);
  }
  return ok ? { status: "ok", slug, key } : { status: "error", message: "That organizer link didn't work." };
}

export async function getOrganizerEvent(slug: string, key: string): Promise<OrganizerEvent | null> {
  return organizerEvent(slug, key);
}

export async function setFinalDate(slug: string, key: string, date: string | null): Promise<OrganizerEvent | null> {
  const ev = await organizerEvent(slug, key);
  if (!ev) return null;
  if (date !== null && !ev.details.dates.includes(date)) return ev;
  await updateEvent(slug, key, { finalDate: date });
  refreshListings();
  trackMarathonDates(slug);
  return organizerEvent(slug, key);
}

/** The organizer deletes the read-a-thon for good, replies and all (Jordan, 11 Dec). The page asks first. */
export async function deleteMarathonEvent(slug: string, key: string): Promise<boolean> {
  const who = await peopleIn(slug).catch(() => []);
  const ok = await deleteEvent(slug, key);
  if (ok) {
    refreshListings();
    trackMarathonDates(slug, who);
  }
  return ok;
}

export async function deleteReply(slug: string, key: string, id: string): Promise<OrganizerEvent | null> {
  await removeResponse(slug, key, id);
  return organizerEvent(slug, key);
}

export type ReplyState = { status: "idle" | "error"; message: string; field?: string } | { status: "ok"; name: string };

export async function replyToMarathon(_prev: ReplyState, form: FormData): Promise<ReplyState> {
  if (clean(form.get("website"), 100)) return { status: "error", message: "Something went wrong. Please try again." };
  const slug = String(form.get("slug") ?? "");
  const name = clean(form.get("name"), 80);
  const contact = clean(form.get("contact"), 254);
  const adults = Math.max(0, Math.min(20, Number(form.get("adults")) || 0));
  // A count, never names (Jordan, 22 Dec). A page opened before the change still sends names: count them and drop them.
  const named = form.getAll("kidName").filter((n) => String(n).trim()).length;
  const kids = Math.max(0, Math.min(12, Math.floor(Number(form.get("kids")) || named)));
  const dates: Record<string, Answer> = {};
  for (const [k, v] of form.entries()) {
    if (k.startsWith("ans:") && isValidISODate(k.slice(4)) && (v === "yes" || v === "maybe" || v === "no")) dates[k.slice(4)] = v;
  }
  const allowed = new Set<string>(HELPS.map(([h]) => h));
  const helps = form.getAll("help").map(String).filter((h): h is Help => allowed.has(h));

  if (name.length < 1) return { status: "error", field: "name", message: "Add your name." };
  if (contact.length < 3) return { status: "error", field: "contact", message: "Add an email or phone number so the organizer can send final details." };
  if (form.get("adult") !== "yes")
    return { status: "error", field: "adult", message: "Replies come from a parent or another adult. Tick the box to confirm that's you." };
  if (adults + kids === 0) return { status: "error", field: "kids", message: "Add at least one person who's coming." };

  const r = await addResponse(
    slug,
    { name, contact, adults, kids, dates, helps, foodNeeds: clean(form.get("foodNeeds"), 200) || null, note: cleanBlock(form.get("note"), 500) || null },
    await ipHash(),
    (await currentPerson())?.id,
  );
  if (r === "missing") return { status: "error", message: "This read-a-thon isn't open any more." };
  if (r === "rate_limited") return { status: "error", message: "That's a lot of replies from here. Please try again later." };
  await trackMarathonReply(slug, dates, kids);
  return { status: "ok", name };
}
