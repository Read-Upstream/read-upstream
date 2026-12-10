"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { createHash } from "crypto";
import { addInterest, authorize, myRating, rawChapter, setRating, updateNotes, type NoteUpdate } from "@/lib/db";
import { lookupBook } from "@/lib/covers";
import { currentPerson, roleIn } from "@/lib/members";
import { isValidISODate } from "@/lib/dates";
import type { Meeting } from "@/lib/types";
import booksData from "@/data/books.json";

// ---------- Interest sign-up ----------

export type InterestState = { status: "idle" | "ok" | "error"; message: string };

export async function joinInterest(_prev: InterestState, form: FormData): Promise<InterestState> {
  // Honeypot: real people never see this field.
  if (String(form.get("website") ?? "").trim()) return { status: "ok", message: "Thanks. You're on the list." };

  const zip = String(form.get("zip") ?? "").trim();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const wants = String(form.get("wants") ?? "either");
  const intent = String(form.get("intent") ?? "join");

  if (!/^\d{5}$/.test(zip)) return { status: "error", message: "Please enter a 5-digit zip code." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 254)
    return { status: "error", message: "Please check your email address." };
  if (!["adults", "kids", "either"].includes(wants) || !["join", "start"].includes(intent))
    return { status: "error", message: "Something went wrong. Please try again." };

  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || "local";
  const ip_hash = createHash("sha256").update(ip + "read-upstream").digest("hex").slice(0, 32);

  try {
    const r = await addInterest({ zip, email, wants, intent, ip_hash });
    if (r === "rate_limited") return { status: "error", message: "Too many sign-ups from here. Please try again in an hour." };
    if (r === "duplicate") return { status: "ok", message: "You're already on the list for that zip code. We'll be in touch." };
  } catch (e) {
    console.error("interest", e);
    return { status: "error", message: "We couldn't save that just now. Please try again." };
  }
  return {
    status: "ok",
    message:
      intent === "start"
        ? "Thanks. We'll email you a starter kit and anyone near you who wants to join."
        : "Thanks. When enough people near you sign up, we'll introduce you.",
  };
}

// ---------- Meeting record ----------

type Ref = { slug: string; number: number; key: string };

/** Signed-in members and organizers of the club don't need the record code. */
async function isClubMember(slug: string) {
  const me = await currentPerson();
  if (!me) return false;
  const c = await rawChapter(slug);
  return Boolean(c && (await roleIn(c.id, me.id)));
}

async function access(ref: Ref) {
  return (await authorize(ref.slug, ref.number, ref.key)) ?? ((await isClubMember(ref.slug)) ? authorize(ref.slug, ref.number, "", true) : null);
}

function cleanList(v: unknown, max: number, len: number): string[] {
  if (!Array.isArray(v)) return [];
  return v.map((x) => String(x).trim().slice(0, len)).filter(Boolean).slice(0, max);
}

export type RecordSnapshot = {
  meeting: Meeting;
  next: Meeting | null;
  myRating: { finished: boolean; stars: number | null } | null;
};

export async function getRecord(ref: Ref, deviceId: string): Promise<RecordSnapshot | null> {
  const auth = await access(ref);
  if (!auth) return null;
  return {
    meeting: auth.meeting,
    next: auth.chapter.meetings.find((m) => m.number === ref.number + 1) ?? null,
    myRating: deviceId ? await myRating(auth.meeting.id, deviceId.slice(0, 64)) : null,
  };
}

export async function saveRating(ref: Ref, deviceId: string, finished: boolean, stars: number | null) {
  const auth = await access(ref);
  if (!auth) return { ok: false as const, error: "That record code didn't work." };
  if (!deviceId || deviceId.length > 64) return { ok: false as const, error: "Bad device." };
  const s = finished && stars ? Math.max(1, Math.min(5, Math.round(stars))) : null;
  await setRating(auth.meeting.id, deviceId, Boolean(finished), s);
  revalidatePath(`/c/${ref.slug}`);
  return { ok: true as const, snapshot: await getRecord(ref, deviceId) };
}

type NoteInput =
  | { field: "questions"; value: string[] }
  | { field: "who_should_read"; value: string }
  | { field: "books_mentioned"; value: string[] }
  | { field: "next_book"; value: { title: string; date: string } };

const titles = new Map(
  (booksData.books as { t: string; a: string; c?: number }[]).map((b) => [b.t.toLowerCase(), b]),
);

export async function saveNote(ref: Ref, input: NoteInput) {
  const auth = await access(ref);
  if (!auth) return { ok: false as const, error: "That record code didn't work." };
  let u: NoteUpdate;
  switch (input.field) {
    case "questions":
      u = { field: "questions", value: cleanList(input.value, 5, 300) };
      break;
    case "books_mentioned":
      u = { field: "books_mentioned", value: cleanList(input.value, 30, 200) };
      break;
    case "who_should_read":
      u = { field: "who_should_read", value: String(input.value ?? "").trim().slice(0, 300) };
      break;
    case "next_book": {
      const title = String(input.value?.title ?? "").trim().slice(0, 200);
      const date = String(input.value?.date ?? "");
      if (date && !isValidISODate(date)) return { ok: false as const, error: "Please pick a date." };
      if (date && date <= auth.meeting.date) return { ok: false as const, error: "The next meeting must be after this one." };
      let author: string | null = null;
      let cover_url: string | null = null;
      const prev = auth.chapter.meetings.find((m) => m.number === ref.number + 1);
      if (title && prev?.book_title === title) {
        author = prev.book_author;
        cover_url = prev.book_cover_url;
      } else if (title) {
        const known = titles.get(title.toLowerCase());
        if (known) {
          author = known.a || null;
          cover_url = known.c ? `https://covers.openlibrary.org/b/id/${known.c}-M.jpg` : null;
        }
        if (!cover_url) {
          const found = await lookupBook(title);
          author = author ?? found.author;
          cover_url = found.cover_url;
        }
      }
      u = { field: "next_book", value: { title, date, author, cover_url } };
      break;
    }
    default:
      return { ok: false as const, error: "Unknown field." };
  }
  await updateNotes(auth.chapter, auth.meeting, u);
  revalidatePath(`/c/${ref.slug}`);
  revalidatePath("/");
  return { ok: true as const };
}

export async function checkKey(slug: string, number: number, key: string) {
  return Boolean(await authorize(slug, number, key));
}
