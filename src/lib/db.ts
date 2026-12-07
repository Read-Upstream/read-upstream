import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { promises as fs } from "fs";
import path from "path";
import { randomUUID, timingSafeEqual } from "crypto";
import type { Chapter, ChapterWithMeetings, Meeting, Notes, Results } from "./types";
import { SEED_CHAPTERS, SEED_MEETINGS } from "./seed";

/**
 * Data access. On Vercel this talks to Supabase with the service role key, which
 * only ever lives on the server. Locally, with no Supabase keys set, it falls back
 * to a JSON file in .data/ so the app runs with zero setup.
 */

type Row<T> = T & { id: string };
type ChapterRow = Row<Chapter> & { record_key: string };
type MeetingRow = Omit<Meeting, "notes" | "results">;
type RatingRow = { id: string; meeting_id: string; device_id: string; finished: boolean; stars: number | null };
type NotesRow = Notes & { meeting_id: string };
export type InterestInput = { zip: string; email: string; wants: string; intent: string; ip_hash: string };

export type NoteUpdate =
  | { field: "questions"; value: string[] }
  | { field: "who_should_read"; value: string }
  | { field: "books_mentioned"; value: string[] }
  | {
      field: "next_book";
      value: { title: string; date: string; author: string | null; cover_url: string | null };
    };

interface Store {
  chapters(): Promise<ChapterRow[]>;
  chapterBySlug(slug: string): Promise<ChapterRow | null>;
  meetings(chapterId: string): Promise<MeetingRow[]>;
  notesFor(meetingIds: string[]): Promise<NotesRow[]>;
  ratingsFor(meetingIds: string[]): Promise<RatingRow[]>;
  upsertRating(r: Omit<RatingRow, "id">): Promise<void>;
  upsertNotes(meetingId: string, patch: Partial<Notes>): Promise<void>;
  upsertMeeting(m: Omit<MeetingRow, "id">): Promise<void>;
  addInterest(i: InterestInput): Promise<"ok" | "duplicate" | "rate_limited">;
}

// ---------- Supabase ----------

function supabaseStore(client: SupabaseClient): Store {
  const must = <T>(res: { data: T | null; error: { message: string } | null }): T => {
    if (res.error) throw new Error(res.error.message);
    return res.data as T;
  };
  return {
    async chapters() {
      return must(await client.from("chapters").select("*").order("created_at"));
    },
    async chapterBySlug(slug) {
      return must(await client.from("chapters").select("*").eq("slug", slug).maybeSingle());
    },
    async meetings(chapterId) {
      return must(
        await client
          .from("meetings")
          .select("id, chapter_id, number, date, book_title, book_author, book_cover_url")
          .eq("chapter_id", chapterId)
          .order("number"),
      );
    },
    async notesFor(ids) {
      if (!ids.length) return [];
      return must(await client.from("meeting_notes").select("*").in("meeting_id", ids));
    },
    async ratingsFor(ids) {
      if (!ids.length) return [];
      return must(await client.from("ratings").select("*").in("meeting_id", ids));
    },
    async upsertRating(r) {
      must(
        await client
          .from("ratings")
          .upsert({ ...r, updated_at: new Date().toISOString() }, { onConflict: "meeting_id,device_id" }),
      );
    },
    async upsertNotes(meetingId, patch) {
      must(
        await client
          .from("meeting_notes")
          .upsert(
            { meeting_id: meetingId, ...patch, updated_at: new Date().toISOString() },
            { onConflict: "meeting_id" },
          ),
      );
    },
    async upsertMeeting(m) {
      must(await client.from("meetings").upsert(m, { onConflict: "chapter_id,number" }));
    },
    async addInterest(i) {
      const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
      const { count } = await client
        .from("interest")
        .select("id", { count: "exact", head: true })
        .eq("ip_hash", i.ip_hash)
        .gte("created_at", since);
      if ((count ?? 0) >= 5) return "rate_limited";
      const { error } = await client.from("interest").insert(i);
      if (error?.code === "23505") return "duplicate";
      if (error) throw new Error(error.message);
      return "ok";
    },
  };
}

// ---------- Local JSON file (development only) ----------

type LocalDB = {
  chapters: ChapterRow[];
  meetings: MeetingRow[];
  notes: NotesRow[];
  ratings: RatingRow[];
  interest: (InterestInput & { id: string; created_at: string })[];
};

const LOCAL_PATH = path.join(process.cwd(), ".data", "local-db.json");

async function loadLocal(): Promise<LocalDB> {
  try {
    return JSON.parse(await fs.readFile(LOCAL_PATH, "utf8"));
  } catch {
    const db: LocalDB = {
      chapters: SEED_CHAPTERS.map((c) => ({ ...c })),
      meetings: SEED_MEETINGS.map((m) => ({ ...m, id: randomUUID() })),
      notes: [],
      ratings: [],
      interest: [],
    };
    await saveLocal(db);
    return db;
  }
}

let writeChain: Promise<unknown> = Promise.resolve();
async function saveLocal(db: LocalDB) {
  await fs.mkdir(path.dirname(LOCAL_PATH), { recursive: true });
  await fs.writeFile(LOCAL_PATH, JSON.stringify(db, null, 2));
}
function mutate(fn: (db: LocalDB) => void | string): Promise<string | void> {
  const next = writeChain.then(async () => {
    const db = await loadLocal();
    const r = fn(db);
    await saveLocal(db);
    return r;
  });
  writeChain = next.catch(() => {});
  return next;
}

const localStore: Store = {
  async chapters() {
    return (await loadLocal()).chapters;
  },
  async chapterBySlug(slug) {
    return (await loadLocal()).chapters.find((c) => c.slug === slug) ?? null;
  },
  async meetings(chapterId) {
    return (await loadLocal()).meetings
      .filter((m) => m.chapter_id === chapterId)
      .sort((a, b) => a.number - b.number);
  },
  async notesFor(ids) {
    return (await loadLocal()).notes.filter((n) => ids.includes(n.meeting_id));
  },
  async ratingsFor(ids) {
    return (await loadLocal()).ratings.filter((r) => ids.includes(r.meeting_id));
  },
  async upsertRating(r) {
    await mutate((db) => {
      const existing = db.ratings.find((x) => x.meeting_id === r.meeting_id && x.device_id === r.device_id);
      if (existing) Object.assign(existing, r);
      else db.ratings.push({ ...r, id: randomUUID() });
    });
  },
  async upsertNotes(meetingId, patch) {
    await mutate((db) => {
      let n = db.notes.find((x) => x.meeting_id === meetingId);
      if (!n) {
        n = { meeting_id: meetingId, ...EMPTY_NOTES };
        db.notes.push(n);
      }
      Object.assign(n, patch, { updated_at: new Date().toISOString() });
    });
  },
  async upsertMeeting(m) {
    await mutate((db) => {
      const existing = db.meetings.find((x) => x.chapter_id === m.chapter_id && x.number === m.number);
      if (existing) Object.assign(existing, m);
      else db.meetings.push({ ...m, id: randomUUID() });
    });
  },
  async addInterest(i) {
    const r = await mutate((db) => {
      const hourAgo = Date.now() - 60 * 60 * 1000;
      if (db.interest.filter((x) => x.ip_hash === i.ip_hash && Date.parse(x.created_at) > hourAgo).length >= 5)
        return "rate_limited";
      if (db.interest.some((x) => x.email === i.email && x.zip === i.zip)) return "duplicate";
      db.interest.push({ ...i, id: randomUUID(), created_at: new Date().toISOString() });
      return "ok";
    });
    return r as "ok" | "duplicate" | "rate_limited";
  },
};

// ---------- Choose a store ----------

let cached: Store | null = null;
function store(): Store {
  if (cached) return cached;
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  if (url && key) {
    cached = supabaseStore(createClient(url, key, { auth: { persistSession: false } }));
  } else if (process.env.VERCEL) {
    throw new Error("Supabase is not connected: set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Vercel.");
  } else {
    cached = localStore;
  }
  return cached;
}

// ---------- Public API used by pages and actions ----------

export const EMPTY_NOTES: Notes = {
  questions: [],
  who_should_read: null,
  books_mentioned: [],
  next_book_title: null,
  next_date: null,
};

export const MIN_FINISHED_FOR_AVERAGE = 3;

export function summarize(ratings: Pick<RatingRow, "finished" | "stars">[]): Results {
  const finished = ratings.filter((r) => r.finished && r.stars);
  const avg =
    finished.length >= MIN_FINISHED_FOR_AVERAGE
      ? Math.round(finished.reduce((s, r) => s + (r.stars ?? 0), 0) / finished.length)
      : null;
  return { members_rated: ratings.length, finished_count: finished.length, avg_stars: avg };
}

function strip(c: ChapterRow): Chapter {
  // never let the record key leave the server
  const { id, slug, name, place, schedule, meeting_time, criteria, format } = c;
  return { id, slug, name, place, schedule, meeting_time, criteria: criteria ?? [], format: format ?? [] };
}

async function assemble(chapter: ChapterRow): Promise<ChapterWithMeetings> {
  const s = store();
  const meetings = await s.meetings(chapter.id);
  const ids = meetings.map((m) => m.id);
  const [notes, ratings] = await Promise.all([s.notesFor(ids), s.ratingsFor(ids)]);
  return {
    ...strip(chapter),
    meetings: meetings.map((m) => {
      const n = notes.find((x) => x.meeting_id === m.id);
      return {
        ...m,
        notes: n
          ? {
              questions: n.questions ?? [],
              who_should_read: n.who_should_read,
              books_mentioned: n.books_mentioned ?? [],
              next_book_title: n.next_book_title,
              next_date: n.next_date,
              updated_at: n.updated_at,
            }
          : null,
        results: summarize(ratings.filter((r) => r.meeting_id === m.id)),
      };
    }),
  };
}

export async function getChapters(): Promise<ChapterWithMeetings[]> {
  const chapters = await store().chapters();
  return Promise.all(chapters.map(assemble));
}

export async function getChapter(slug: string): Promise<ChapterWithMeetings | null> {
  const c = await store().chapterBySlug(slug);
  return c ? assemble(c) : null;
}

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

/** Returns the chapter and meeting if the record key is right, otherwise null. */
export async function authorize(slug: string, number: number, key: string) {
  const c = await store().chapterBySlug(slug);
  if (!c || !key || !safeEqual(c.record_key, key.trim())) return null;
  const full = await assemble(c);
  const meeting = full.meetings.find((m) => m.number === number);
  if (!meeting) return null;
  return { chapter: full, meeting };
}

export async function myRating(meetingId: string, deviceId: string) {
  const r = (await store().ratingsFor([meetingId])).find((x) => x.device_id === deviceId);
  return r ? { finished: r.finished, stars: r.stars } : null;
}

export async function setRating(meetingId: string, deviceId: string, finished: boolean, stars: number | null) {
  await store().upsertRating({ meeting_id: meetingId, device_id: deviceId, finished, stars: finished ? stars : null });
}

export async function updateNotes(chapter: ChapterWithMeetings, meeting: Meeting, u: NoteUpdate) {
  const s = store();
  if (u.field === "next_book") {
    await s.upsertNotes(meeting.id, { next_book_title: u.value.title || null, next_date: u.value.date || null });
    if (u.value.date) {
      const nextNumber = meeting.number + 1;
      const existing = chapter.meetings.find((m) => m.number === nextNumber);
      await s.upsertMeeting({
        chapter_id: chapter.id,
        number: nextNumber,
        date: u.value.date,
        book_title: u.value.title || existing?.book_title || null,
        book_author: u.value.title ? u.value.author : existing?.book_author ?? null,
        book_cover_url: u.value.title ? u.value.cover_url : existing?.book_cover_url ?? null,
      });
    }
    return;
  }
  await s.upsertNotes(meeting.id, { [u.field]: u.value } as Partial<Notes>);
}

export async function addInterest(i: InterestInput) {
  return store().addInterest(i);
}
