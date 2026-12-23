import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { promises as fs } from "fs";
import path from "path";
import { createHash, randomBytes, randomUUID, timingSafeEqual } from "crypto";
import type { Chapter, ChapterWithMeetings, Meeting, Notes, Results } from "./types";
import { SEED_ADDRESS_HISTORY, SEED_CHAPTERS, SEED_MEETINGS } from "./seed";
import { numbered } from "./club-address";
import { mergeRatings } from "./rating-merge";
import { UNDATED, todayISO } from "./dates";
import { forEveryone, hidesWhere } from "./clubs";
import { bookCover } from "./books";

/**
 * Data access. On Vercel this talks to Supabase with the service role key, which
 * only ever lives on the server. Locally, with no Supabase keys set, it falls back
 * to a JSON file in .data/ so the app runs with zero setup.
 */

type Row<T> = T & { id: string };
type ChapterRow = Row<Chapter> & {
  record_key: string;
  organizer_key_hash?: string | null;
  /** Imported ratings waiting for whoever claims the club with its organizer link (0049). */
  held_ratings?: boolean | null;
  organizer_email?: string | null;
  zip?: string | null;
  creator_ip_hash?: string | null;
  setup_done?: boolean | null;
  invite_code?: string | null;
  who_can_invite?: "organizers" | "members" | null;
  /** Show members the "Invite someone" card on the club page (0038). */
  invite_prompt?: boolean | null;
  book_picking?: BookPicking | null;
  /** Come even if you didn't finish the book; spoilers are allowed (0051). */
  spoilers_ok?: boolean | null;
  /** No upcoming meeting planned, on purpose (0052). */
  no_meeting_planned?: boolean | null;
  /** Kids' and family clubs: visitors may see the city and meeting months (0054). Missing = hidden. */
  shows_where?: boolean | null;
  /** Book picks by turns (0045): how length is measured, the limit (null = none), days voting stays open. */
  pick_measure?: "pages" | "hours" | null;
  pick_limit?: number | null;
  pick_days?: number | null;
  pick_length_rule?: "one-long" | "hard" | null;
  mix?: import("./genres").Mix | null;
  proposal_cap?: number | null;
  auto_emails?: { announce?: boolean; recap?: boolean; welcome?: boolean } | null;
  auto_sender_id?: string | null;
  existing_club?: boolean | null;
  listed?: boolean | null;
  /** Whether the shared pages may show this club (0034). Missing = from before the rule, so approved. */
  shared_status?: SharedStatus | null;
  /** Members-only video call link (virtual clubs). */
  video_url?: string | null;
  /** Gets a site-wide banner before each session (0022). */
  featured?: boolean | null;
  /** The featured club's announcement bar is on (0044). Missing = on. */
  banner_on?: boolean | null;
  /** Street address, members only (0017). */
  address?: string | null;
  lat?: number | null;
  lng?: number | null;
  created_at?: string;
};
export type ChapterPatch = Partial<
  Pick<
    ChapterRow,
    "name" | "place" | "schedule" | "meeting_time" | "criteria" | "format" | "ages" | "about" | "town" | "setup_done" | "invite_code" | "who_can_invite" | "invite_prompt" | "founded" | "listed" | "book_picking" | "spoilers_ok" | "no_meeting_planned" | "shows_where" | "pick_measure" | "pick_limit" | "pick_days" | "pick_length_rule" | "mix" | "proposal_cap" | "auto_emails" | "auto_sender_id" | "virtual" | "video_url" | "time_zone" | "open_signup" | "open_join" | "banner_on" | "time_format" | "address" | "lat" | "lng" | "shared_status" | "organizer_key_hash" | "held_ratings"
  >
>;
export type SharedStatus = "auto" | "approved";
/**
 * How a club picks its next book. "turns": one member proposes three, everyone votes, weighted by attendance (0045).
 * "wheel": a spin among members at the meeting who haven't picked yet this time around; they choose the book (0051).
 */
export type BookPicking = "organizer" | "vote" | "group" | "turns" | "wheel";
export type PickRules = { measure: "pages" | "hours"; limit: number | null; rule: "one-long" | "hard"; days: number };
export const pickRulesOf = (c: Pick<ChapterRow, "pick_measure" | "pick_limit" | "pick_days" | "pick_length_rule">): PickRules => ({
  measure: c.pick_measure === "hours" ? "hours" : "pages",
  limit: c.pick_limit == null ? null : Number(c.pick_limit),
  rule: c.pick_length_rule === "hard" ? "hard" : "one-long",
  days: c.pick_days ?? 7,
});
type MeetingExtras = "date_precision" | "club_rating" | "imported";
// The newer columns are optional so older local files (and the seed) still load.
type MeetingRow = Omit<Meeting, "notes" | "results" | MeetingExtras> & Partial<Pick<Meeting, MeetingExtras>>;
export type NewMeeting = Omit<MeetingRow, "id" | "chapter_id">;
type RatingRow = { id: string; meeting_id: string; device_id: string; finished: boolean; stars: number | null; updated_at?: string };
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
  /** Every meeting of these clubs, in one query. */
  meetingsOf(chapterIds: string[]): Promise<MeetingRow[]>;
  notesFor(meetingIds: string[]): Promise<NotesRow[]>;
  ratingsFor(meetingIds: string[]): Promise<RatingRow[]>;
  upsertRating(r: Omit<RatingRow, "id">): Promise<void>;
  upsertNotes(meetingId: string, patch: Partial<Notes>): Promise<void>;
  upsertMeeting(m: Omit<MeetingRow, "id">): Promise<void>;
  addInterest(i: InterestInput): Promise<"ok" | "duplicate" | "rate_limited">;
  createChapter(c: Omit<ChapterRow, "id">): Promise<"ok" | "taken">;
  /** Whether an address is a club's now or was one's before (club_address_history, 0050). */
  addressTaken(slug: string): Promise<boolean>;
  /** Moves a club to a new address; the old one goes in club_address_history so it redirects for good. */
  renameChapter(id: string, slug: string): Promise<"ok" | "taken">;
  updateChapter(id: string, patch: ChapterPatch): Promise<void>;
  deleteMeeting(chapterId: string, number: number): Promise<void>;
  insertMeetings(rows: Omit<MeetingRow, "id">[]): Promise<void>;
  renumberMeeting(chapterId: string, from: number, to: number): Promise<void>;
  recentChaptersFrom(ipHash: string): Promise<number>;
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
      const c = must(await client.from("chapters").select("*").eq("slug", slug).maybeSingle());
      if (c) return c;
      // An old address: the club it belonged to (a tab left open, an action sent from the old page).
      const h = must(await client.from("club_address_history").select("chapter_id").eq("old_slug", slug).maybeSingle()) as { chapter_id: string } | null;
      return h ? must(await client.from("chapters").select("*").eq("id", h.chapter_id).maybeSingle()) : null;
    },
    async addressTaken(slug) {
      const [a, b] = await Promise.all([
        client.from("chapters").select("id", { count: "exact", head: true }).eq("slug", slug),
        client.from("club_address_history").select("old_slug", { count: "exact", head: true }).eq("old_slug", slug),
      ]);
      if (a.error || b.error) throw new Error((a.error ?? b.error)!.message);
      return (a.count ?? 0) + (b.count ?? 0) > 0;
    },
    async renameChapter(id, slug) {
      const { data, error } = await client.rpc("rename_club_address", { club: id, new_slug: slug });
      if (error) throw new Error(error.message);
      return data === "ok" ? "ok" : "taken";
    },
    async meetings(chapterId) {
      return must(
        await client
          .from("meetings")
          .select("id, chapter_id, number, date, book_title, book_author, book_cover_url, date_precision, club_rating, imported")
          .eq("chapter_id", chapterId)
          .order("number"),
      );
    },
    async meetingsOf(chapterIds) {
      if (!chapterIds.length) return [];
      return must(
        await client
          .from("meetings")
          .select("id, chapter_id, number, date, book_title, book_author, book_cover_url, date_precision, club_rating, imported")
          .in("chapter_id", chapterIds)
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
    async createChapter(c) {
      const { error } = await client.from("chapters").insert(c);
      if (error?.code === "23505") return "taken";
      if (error) throw new Error(error.message);
      return "ok";
    },
    async updateChapter(id, patch) {
      must(await client.from("chapters").update(patch).eq("id", id));
    },
    async deleteMeeting(chapterId, number) {
      must(await client.from("meetings").delete().eq("chapter_id", chapterId).eq("number", number));
    },
    async insertMeetings(rows) {
      for (let i = 0; i < rows.length; i += 200) must(await client.from("meetings").insert(rows.slice(i, i + 200)));
    },
    async renumberMeeting(chapterId, from, to) {
      must(await client.from("meetings").update({ number: to }).eq("chapter_id", chapterId).eq("number", from));
    },
    async recentChaptersFrom(ipHash) {
      const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const { count } = await client
        .from("chapters")
        .select("id", { count: "exact", head: true })
        .eq("creator_ip_hash", ipHash)
        .gte("created_at", since);
      return count ?? 0;
    },
  };
}

// ---------- Local JSON file (development only) ----------

export type SuggestionRow = {
  id: string;
  /** null for feedback from a page that isn't a book page (migration 0040). */
  book_slug: string | null;
  book_title: string | null;
  /** The page the feedback came from (migration 0040). */
  page_path?: string | null;
  section: string;
  body: string;
  name: string | null;
  email: string | null;
  person_id: string | null;
  ip_hash: string;
  status: "open" | "done" | "declined";
  created_at: string;
};

type LocalDB = {
  chapters: ChapterRow[];
  meetings: MeetingRow[];
  notes: NotesRow[];
  ratings: RatingRow[];
  interest: (InterestInput & { id: string; created_at: string })[];
  /** Old club addresses (0050). Optional so older local files still load. */
  address_history?: { old_slug: string; chapter_id: string; created_at: string }[];
  // Member accounts (see members.ts). Optional so older local files still load.
  people?: { id: string; email: string; name: string; password_hash: string; created_at: string; email_reminders?: boolean; club_emails?: boolean; last_initial?: boolean }[];
  password_resets?: { token_hash: string; person_id: string; expires_at: string; used_at: string | null; created_at: string }[];
  reminder_log?: { meeting_id: string; person_id: string; kind: "two_days"; sent_at: string }[];
  club_emails?: { id: string; chapter_id: string; sender_id: string | null; subject: string; body: string; recipients: number; sent_at: string; kind?: string; meeting_id?: string | null; to_person?: string | null }[];
  sessions?: { token_hash: string; person_id: string; expires_at: string }[];
  club_signups?: { chapter_id: string; email: string; name: string | null; ip_hash: string; created_at: string }[];
  memberships?: { chapter_id: string; person_id: string; role: "organizer" | "member"; joined_at: string }[];
  // Reader suggestions for book pages (see suggestions.ts).
  book_suggestions?: SuggestionRow[];
  proposals?: {
    id: string;
    chapter_id: string;
    person_id: string | null;
    title: string;
    author: string | null;
    cover_url: string | null;
    note: string | null;
    status: "open" | "picked" | "removed";
    created_at: string;
  }[];
  // Per-meeting page (see meetings.ts).
  meeting_details?: { meeting_id: string; place: string | null; start_time: string | null; host_id: string | null; video_url?: string | null }[];
  meeting_addresses?: { meeting_id: string; address: string; lat: number | null; lng: number | null; updated_at: string }[];
  rsvps?: { meeting_id: string; person_id: string; answer: "yes" | "maybe" | "no"; guests: number; updated_at: string }[];
  proposal_votes?: { proposal_id: string; person_id: string; created_at: string }[];
  attendance?: { meeting_id: string; person_id: string; marked_at: string; finished?: boolean }[];
  meeting_guests?: { id: string; meeting_id: string; name: string; email: string | null; created_at: string }[];
  member_reviews?: { meeting_id: string; person_id: string; finished: boolean; stars: number | null; review: string | null; shown?: "members" | "name" | "anonymous"; updated_at: string }[];
  meeting_questions?: { id: string; meeting_id: string; person_id: string | null; body: string; hidden: boolean; created_at: string }[];
  // Book picks by turns (see picks.ts).
  pick_rounds?: import("./picks").RoundRow[];
  pick_options?: import("./picks").OptionRow[];
  pick_votes?: import("./picks").VoteRow[];
  // Connected apps (see connections.ts).
  connections?: import("./connections").Connection[];
  connection_events?: import("./connections").SentEvent[];
  // Developer platform (see api.ts).
  api_apps?: import("./api").ApiApp[];
  api_codes?: { code_hash: string; app_id: string; person_id: string; scopes: string[]; redirect_uri: string; code_challenge: string; expires_at: string; used_at: string | null }[];
  api_grants?: import("./api").Grant[];
};
export type { LocalDB };

const LOCAL_PATH = path.join(process.cwd(), ".data", "local-db.json");

export async function loadLocal(): Promise<LocalDB> {
  try {
    return JSON.parse(await fs.readFile(LOCAL_PATH, "utf8"));
  } catch {
    const db: LocalDB = {
      chapters: SEED_CHAPTERS.map((c) => ({ ...c })),
      meetings: SEED_MEETINGS.map((m) => ({ ...m, id: randomUUID() })),
      notes: [],
      ratings: [],
      interest: [],
      address_history: SEED_ADDRESS_HISTORY.map((h) => ({ ...h, created_at: new Date().toISOString() })),
    };
    await saveLocal(db);
    return db;
  }
}

let writeChain: Promise<unknown> = Promise.resolve();
async function saveLocal(db: LocalDB) {
  await fs.mkdir(path.dirname(LOCAL_PATH), { recursive: true });
  // Write then rename, so a read at the same moment never sees half a file (and reseeds).
  const tmp = `${LOCAL_PATH}.${process.pid}.${randomUUID()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(db, null, 2));
  await fs.rename(tmp, LOCAL_PATH);
}
export function mutate(fn: (db: LocalDB) => void | string): Promise<string | void> {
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
    const db = await loadLocal();
    const c = db.chapters.find((x) => x.slug === slug);
    if (c) return c;
    const h = db.address_history?.find((x) => x.old_slug === slug);
    return (h && db.chapters.find((x) => x.id === h.chapter_id)) ?? null;
  },
  async addressTaken(slug) {
    const db = await loadLocal();
    return db.chapters.some((x) => x.slug === slug) || Boolean(db.address_history?.some((x) => x.old_slug === slug));
  },
  async renameChapter(id, slug) {
    const r = await mutate((db) => {
      const c = db.chapters.find((x) => x.id === id);
      if (!c) return "taken";
      if (c.slug === slug) return "ok";
      const h = (db.address_history ??= []);
      if (db.chapters.some((x) => x.slug === slug) || h.some((x) => x.old_slug === slug && x.chapter_id !== id)) return "taken";
      db.address_history = h.filter((x) => x.old_slug !== slug);
      db.address_history.push({ old_slug: c.slug, chapter_id: id, created_at: new Date().toISOString() });
      c.slug = slug;
      return "ok";
    });
    return r as "ok" | "taken";
  },
  async meetings(chapterId) {
    return (await loadLocal()).meetings
      .filter((m) => m.chapter_id === chapterId)
      .sort((a, b) => a.number - b.number);
  },
  async meetingsOf(chapterIds) {
    return (await loadLocal()).meetings
      .filter((m) => chapterIds.includes(m.chapter_id))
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
  async createChapter(c) {
    const r = await mutate((db) => {
      if (db.chapters.some((x) => x.slug === c.slug)) return "taken";
      db.chapters.push({ ...c, id: randomUUID(), created_at: new Date().toISOString() });
      return "ok";
    });
    return r as "ok" | "taken";
  },
  async updateChapter(id, patch) {
    await mutate((db) => {
      const c = db.chapters.find((x) => x.id === id);
      if (c) Object.assign(c, patch);
    });
  },
  async deleteMeeting(chapterId, number) {
    await mutate((db) => {
      const m = db.meetings.find((x) => x.chapter_id === chapterId && x.number === number);
      if (!m) return;
      db.meetings = db.meetings.filter((x) => x !== m);
      db.notes = db.notes.filter((n) => n.meeting_id !== m.id);
      db.ratings = db.ratings.filter((r) => r.meeting_id !== m.id);
    });
  },
  async insertMeetings(rows) {
    await mutate((db) => {
      for (const r of rows) {
        if (db.meetings.some((x) => x.chapter_id === r.chapter_id && x.number === r.number)) throw new Error("duplicate meeting number");
        db.meetings.push({ ...r, id: randomUUID() });
      }
    });
  },
  async renumberMeeting(chapterId, from, to) {
    await mutate((db) => {
      const m = db.meetings.find((x) => x.chapter_id === chapterId && x.number === from);
      if (m) m.number = to;
    });
  },
  async recentChaptersFrom(ipHash) {
    const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
    return (await loadLocal()).chapters.filter(
      (c) => c.creator_ip_hash === ipHash && c.created_at && Date.parse(c.created_at) > dayAgo,
    ).length;
  },
};

// ---------- Choose a store ----------

let cached: Store | null = null;
let cachedClient: SupabaseClient | null = null;

/** The Supabase service client, or null when running locally on the JSON file. */
export function serviceClient(): SupabaseClient | null {
  store();
  return cachedClient;
}

/** A fresh client for one auth call (sign-in sets session state on the client). */
export function freshAuthClient(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  return url && key ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null;
}

function store(): Store {
  if (cached) return cached;
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  if (url && key) {
    cachedClient = createClient(url, key, { auth: { persistSession: false } });
    cached = supabaseStore(cachedClient);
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

/**
 * A meeting's results. A meeting from a club's brought history (imported) shows its average from the first member's
 * rating, to the half (Jordan, 12 Dec: the club's old ratings became the organizer's own, and members add theirs by
 * claiming past meetings). A meeting held here waits for three, in whole numbers, as before.
 */
export function summarize(ratings: Pick<RatingRow, "finished" | "stars">[], imported = false): Results {
  const finished = ratings.filter((r) => r.finished && r.stars);
  const mean = finished.length ? finished.reduce((s, r) => s + Number(r.stars ?? 0), 0) / finished.length : 0;
  const avg =
    finished.length >= (imported ? 1 : MIN_FINISHED_FOR_AVERAGE)
      ? imported
        ? Math.round(mean * 2) / 2
        : Math.round(mean)
      : null;
  return { members_rated: ratings.length, finished_count: finished.length, avg_stars: avg };
}

function strip(c: ChapterRow): Chapter {
  // never let the record key leave the server
  const { id, slug, name, place, schedule, meeting_time, criteria, format } = c;
  return {
    id,
    slug,
    name,
    audience: c.audience ?? "adults",
    town: c.town ?? null,
    ages: c.ages ?? null,
    about: c.about ?? null,
    place,
    schedule,
    meeting_time,
    criteria: criteria ?? [],
    format: format ?? [],
    founded: c.founded ?? null,
    virtual: Boolean(c.virtual),
    time_zone: c.time_zone ?? null,
    open_signup: Boolean(c.open_signup),
    open_join: Boolean(c.open_join),
    spoilers_ok: Boolean(c.spoilers_ok),
    no_meeting_planned: Boolean(c.no_meeting_planned),
    shows_where: Boolean(c.shows_where),
    time_format: c.time_format === "24h" ? "24h" : "12h",
  };
}

/** Members' own reviews count toward a book's results the same way as anonymous ratings. */
async function reviewRatingsFor(ids: string[]): Promise<{ meeting_id: string; person_id: string; finished: boolean; stars: number | null }[]> {
  if (!ids.length) return [];
  const client = serviceClient();
  if (client) {
    const { data, error } = await client.from("member_reviews").select("meeting_id, person_id, finished, stars").in("meeting_id", ids);
    if (error) {
      // Before migration 0008 has run, the table doesn't exist yet.
      console.error("member_reviews", error.message);
      return [];
    }
    return data ?? [];
  }
  return ((await loadLocal()).member_reviews ?? []).filter((r) => ids.includes(r.meeting_id));
}

/** Who was marked as coming to each meeting, so anonymous ratings aren't counted on top of the same people's reviews. */
async function attendeesFor(ids: string[]): Promise<{ meeting_id: string; person_id: string }[]> {
  if (!ids.length) return [];
  const client = serviceClient();
  if (client) {
    const { data, error } = await client.from("attendance").select("meeting_id, person_id").in("meeting_id", ids);
    if (error) {
      console.error("attendance", error.message);
      return [];
    }
    return data ?? [];
  }
  return ((await loadLocal()).attendance ?? []).filter((r) => ids.includes(r.meeting_id));
}

/** Runs a lookup by ids in batches, so a club with hundreds of meetings never builds a URL too long for the API. */
async function inBatches<T>(ids: string[], get: (ids: string[]) => Promise<T[]>): Promise<T[]> {
  if (ids.length <= 150) return get(ids);
  const parts: string[][] = [];
  for (let i = 0; i < ids.length; i += 150) parts.push(ids.slice(i, i + 150));
  return (await Promise.all(parts.map(get))).flat();
}

/**
 * Clubs with their meetings, notes and ratings, in three database rounds however many clubs there are (Jordan,
 * 12 Dec: My Book Clubs took over 10 seconds when each club was loaded with its own string of queries).
 */
async function assembleMany(chapters: ChapterRow[]): Promise<ChapterWithMeetings[]> {
  if (!chapters.length) return [];
  const s = store();
  const meetings = chapters.length === 1 ? await s.meetings(chapters[0].id) : await s.meetingsOf(chapters.map((c) => c.id));
  const ids = meetings.map((m) => m.id);
  const [notes, ratings, reviews, came] = await Promise.all([
    inBatches(ids, (x) => s.notesFor(x)),
    inBatches(ids, (x) => s.ratingsFor(x)),
    inBatches(ids, reviewRatingsFor),
    inBatches(ids, attendeesFor),
  ]);
  const noteOf = new Map(notes.map((n) => [n.meeting_id, n]));
  const resultsOf = new Map<string, ReturnType<typeof mergeRatings>>();
  for (const r of mergeRatings(ratings, reviews, came)) resultsOf.set(r.meeting_id, [...(resultsOf.get(r.meeting_id) ?? []), r]);
  return chapters.map((chapter) => ({
    ...strip(chapter),
    meetings: meetings
      .filter((m) => m.chapter_id === chapter.id)
      .map((m) => {
        const n = noteOf.get(m.id);
        return {
          ...m,
          // One cover per book, site-wide: the catalog's when it has the title, else the one saved with the meeting.
          book_cover_url: m.book_title ? bookCover(m.book_title, m.book_cover_url) : m.book_cover_url,
          date_precision: m.date_precision ?? "day",
          club_rating: m.club_rating == null ? null : Number(m.club_rating),
          imported: Boolean(m.imported),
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
          // Anonymous ratings from the shared record plus signed-in members' reviews, one per person (rating-merge.ts).
          results: summarize(resultsOf.get(m.id) ?? [], Boolean(m.imported)),
        };
      }),
  }));
}

async function assemble(chapter: ChapterRow): Promise<ChapterWithMeetings> {
  return (await assembleMany([chapter]))[0];
}

export async function getChapters(): Promise<ChapterWithMeetings[]> {
  return assembleMany(await store().chapters());
}

/**
 * Several clubs by slug, loaded together (My Account's tabs list every club you're in). Once per request.
 * Clubs that don't exist are left out of the map.
 */
export const chaptersBySlug = cache(async (key: string): Promise<Map<string, ChapterWithMeetings>> => {
  const slugs = new Set(key.split(",").filter(Boolean));
  if (!slugs.size) return new Map();
  const rows = (await store().chapters()).filter((c) => slugs.has(c.slug));
  return new Map((await assembleMany(rows)).map((c) => [c.slug, c]));
});
/** chaptersBySlug for a list of slugs. */
export function chaptersFor(slugs: string[]) {
  return chaptersBySlug([...new Set(slugs)].sort().join(","));
}

/**
 * Clubs on "What clubs are reading": set up, listed, trusted on the shared pages, with at least one meeting. A kids' or
 * family club comes without where and when it meets, unless its organizer shows them.
 */
export async function getListedChapters(): Promise<ChapterWithMeetings[]> {
  const rows = (await store().chapters()).filter((c) => c.listed !== false && c.setup_done !== false);
  return (await withTrust(rows)).map((x) => forEveryone(x.chapter)).filter((c) => c.meetings.length > 0);
}

// ---------- Shared pages (0034) ----------
//
// A club's own page shows whatever the club chooses. The shared pages (What clubs are reading, the homepage,
// the club books in the catalog, the public API) only borrow from clubs that have shown they are real: a new
// club earns its place by holding a meeting here that 3 or more people finished and rated. So a troll can't
// start a club, paste in 400 titles and have them on readupstream.org a minute later (Jordan, 10 Dec). Clubs
// from before the rule are "approved" and stay as they were.

/** People who finished the book and rated it, at one meeting held here, for a new club to earn its place. */
export const SHARED_RATERS = 3;

const statusOf = (c: ChapterRow): SharedStatus => c.shared_status ?? "approved";

/** Whether a new club has earned its place on the shared pages. Ratings only count from people who finished. */
export function earnedSharedSpot(meetings: ChapterWithMeetings["meetings"], today = todayISO()) {
  return meetings.some((m) => !m.imported && m.date < today && m.results.finished_count >= SHARED_RATERS);
}

/** The rows the shared pages may use, assembled, and whether each is from before the rule. */
async function withTrust(rows: ChapterRow[]): Promise<{ chapter: ChapterWithMeetings; approved: boolean }[]> {
  const today = todayISO();
  const assembled = await assembleMany(rows);
  const out = rows.map((r, i) => {
    const chapter = assembled[i];
    if (statusOf(r) === "approved") return { chapter, approved: true };
    return earnedSharedSpot(chapter.meetings, today) ? { chapter, approved: false } : null;
  });
  return out.filter((x): x is { chapter: ChapterWithMeetings; approved: boolean } => x !== null);
}

/** Every club the catalog may take books from (listed or not), and whether it's from before the rule. */
export async function trustedChapters() {
  return withTrust(await store().chapters());
}

/**
 * Every club with its meetings, kept in Vercel's data cache for a minute and shared by every visitor (and across
 * deploys). For pages that are the same for everyone, like a book page, so a first visit doesn't wait on a dozen
 * database round trips to Supabase. Never for a club's own pages, which show edits at once.
 */
export const cachedChapters = unstable_cache(() => getChapters(), ["all-chapters-v1"], { revalidate: 60, tags: ["chapters"] });
/** trustedChapters, cached the same way, for the catalog of club-added books. */
export const cachedTrustedChapters = unstable_cache(() => trustedChapters(), ["trusted-chapters-v1"], { revalidate: 60, tags: ["chapters"] });

export async function getChapter(slug: string): Promise<ChapterWithMeetings | null> {
  const c = await store().chapterBySlug(slug);
  return c ? assemble(c) : null;
}

/** getChapter once per page view: a club page's title and its body share one load instead of two. Read-only pages only. */
export const chapterForPage = cache(getChapter);

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

/** The chapter and one of its meetings. Call only after checking the caller is a signed-in member of this club. */
export async function meetingInClub(slug: string, number: number) {
  const c = await store().chapterBySlug(slug);
  if (!c) return null;
  const full = await assemble(c);
  const meeting = full.meetings.find((m) => m.number === number);
  if (!meeting) return null;
  return { chapter: full, meeting };
}

export async function updateNotes(chapter: ChapterWithMeetings, meeting: Meeting, u: NoteUpdate) {
  const s = store();
  if (u.field === "next_book") {
    await s.upsertNotes(meeting.id, { next_book_title: u.value.title || null, next_date: u.value.date || null });
    const nextNumber = meeting.number + 1;
    const existing = chapter.meetings.find((m) => m.number === nextNumber);
    // No date yet (the club decides it later): keep the next meeting's date, or leave it to be decided.
    const date = u.value.date || existing?.date || (u.value.title ? UNDATED : "");
    if (date) {
      await s.upsertMeeting({
        chapter_id: chapter.id,
        number: nextNumber,
        date,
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

// ---------- Clubs and organizers ----------

export function hashKey(key: string) {
  return createHash("sha256").update(key).digest("hex");
}

function newKey(bytes: number) {
  return randomBytes(bytes).toString("base64url");
}

export type NewClub = Pick<Chapter, "name" | "audience" | "town" | "ages" | "criteria" | "format" | "founded" | "virtual" | "time_zone"> & {
  existing: boolean;
  baseSlug: string;
  zip: string | null;
  email: string | null;
  ip_hash: string;
};

export const MAX_CLUBS_PER_DAY = 5;

/** Creates a chapter and returns its slug and the private organizer key (shown once, never stored). */
export async function createClub(c: NewClub): Promise<{ slug: string; key: string } | "rate_limited"> {
  const s = store();
  if ((await s.recentChaptersFrom(c.ip_hash)) >= MAX_CLUBS_PER_DAY) return "rate_limited";
  const key = newKey(12);
  for (let i = 1; i <= 50; i++) {
    const slug = numbered(c.baseSlug, i);
    // An old address keeps pointing at its club, so a new club can't have it.
    if (await s.addressTaken(slug)) continue;
    const r = await s.createChapter({
      slug,
      name: c.name,
      audience: c.audience,
      town: c.town,
      ages: c.ages,
      founded: c.founded,
      existing_club: c.existing,
      virtual: c.virtual,
      time_zone: c.time_zone,
      video_url: null,
      open_signup: false,
      open_join: false,
      time_format: "12h",
      about: null,
      place: null,
      schedule: null,
      meeting_time: null,
      criteria: c.criteria,
      format: c.format,
      record_key: newKey(6).replace(/[-_]/g, "x").slice(0, 8).toLowerCase(),
      organizer_key_hash: hashKey(key),
      organizer_email: c.email,
      invite_code: newKey(6).replace(/[-_]/g, "x").slice(0, 8).toLowerCase(),
      who_can_invite: "organizers",
      zip: c.zip,
      creator_ip_hash: c.ip_hash,
      setup_done: false,
      shared_status: "auto",
    });
    if (r === "ok") return { slug, key };
  }
  throw new Error("Could not find a free address for this club.");
}

export type OrganizerView = {
  chapter: ChapterWithMeetings;
  /** Started from "Bring your club" (a club that already meets). */
  existing: boolean;
  /** Shown on "What clubs are reading". */
  listed: boolean;
  /** Whether the shared pages may show the club yet (0034): a new club needs a meeting here that 3+ people finished and rated. */
  shared: boolean;
  email: string | null;
  setupDone: boolean;
  inviteCode: string;
  whoCanInvite: "organizers" | "members";
  invitePrompt: boolean;
  /** Gets the announcement bar under the header (0022), and whether it's on (0044). */
  featured: boolean;
  bannerOn: boolean;
  bookPicking: BookPicking;
  spoilersOk: boolean;
  pickRules: PickRules;
  mix: import("./genres").Mix | null;
  /** Max open proposals per member; null = no limit. */
  proposalCap: number | null;
  /** Virtual clubs: the members-only video call link. */
  videoUrl: string | null;
  /** Street address (members only). */
  address: string | null;
  lat: number | null;
  lng: number | null;
  virtual: boolean;
};

/** Private chapter fields for the members area (never sent to the public page). */
export async function chapterPrivate(slug: string) {
  const c = await store().chapterBySlug(slug);
  if (!c) return null;
  return {
    id: c.id,
    inviteCode: c.invite_code ?? "",
    whoCanInvite: (c.who_can_invite ?? "organizers") as "organizers" | "members",
    invitePrompt: c.invite_prompt !== false,
    bookPicking: (c.book_picking ?? "organizer") as BookPicking,
    spoilersOk: Boolean(c.spoilers_ok),
    pickRules: pickRulesOf(c),
    mix: c.mix ?? null,
    proposalCap: c.proposal_cap === undefined ? 5 : c.proposal_cap,
    listed: c.listed !== false,
    email: c.organizer_email ?? null,
    setupDone: c.setup_done !== false,
    videoUrl: c.virtual ? c.video_url ?? null : null,
    address: c.address ?? null,
    virtual: Boolean(c.virtual),
  };
}

export function keyMatches(c: { organizer_key_hash?: string | null }, key: string) {
  return Boolean(key && c.organizer_key_hash && safeEqual(c.organizer_key_hash, hashKey(key.trim())));
}

/** Organizer view by chapter, once the caller has been authorized some other way (e.g. signed-in organizer). */
export async function organizerViewFor(slug: string): Promise<OrganizerView | null> {
  const c = await store().chapterBySlug(slug);
  if (!c) return null;
  return viewOf(c, await assemble(c));
}

/** organizerViewFor for several clubs, loaded together (the Organizer tab and Events list every club you run). */
export async function organizerViewsFor(slugs: string[]): Promise<Map<string, OrganizerView>> {
  const want = new Set(slugs);
  if (!want.size) return new Map();
  const rows = (await store().chapters()).filter((c) => want.has(c.slug));
  const full = await assembleMany(rows);
  return new Map(rows.map((c, i) => [c.slug, viewOf(c, full[i])]));
}

function viewOf(c: ChapterRow, chapter: ChapterWithMeetings): OrganizerView {
  return {
    chapter,
    existing: Boolean(c.existing_club),
    listed: c.listed !== false,
    shared: statusOf(c) === "approved" || earnedSharedSpot(chapter.meetings),
    email: c.organizer_email ?? null,
    setupDone: c.setup_done !== false,
    inviteCode: c.invite_code ?? "",
    whoCanInvite: c.who_can_invite ?? "organizers",
    invitePrompt: c.invite_prompt !== false,
    featured: Boolean(c.featured),
    bannerOn: c.banner_on !== false,
    bookPicking: c.book_picking ?? "organizer",
    spoilersOk: Boolean(c.spoilers_ok),
    pickRules: pickRulesOf(c),
    mix: c.mix ?? null,
    proposalCap: c.proposal_cap === undefined ? 5 : c.proposal_cap,
    videoUrl: c.video_url ?? null,
    address: c.address ?? null,
    lat: c.lat ?? null,
    lng: c.lng ?? null,
    virtual: Boolean(c.virtual),
  };
}

/** For the homepage: listed clubs with their meetings, and a town-level pin (rounded, so no street address leaks). */
export async function homepageClubs(): Promise<(ChapterWithMeetings & { pin: { lat: number; lng: number } | null; online: boolean })[]> {
  const rows = (await store().chapters()).filter((c) => c.listed !== false && c.setup_done !== false);
  const round = (n: number) => Math.round(n * 10) / 10;
  const byId = new Map(rows.map((r) => [r.id, r]));
  return (await withTrust(rows)).map(({ chapter }) => {
    const c = byId.get(chapter.id)!;
    return {
      ...forEveryone(chapter),
      online: Boolean(c.virtual),
      pin: !hidesWhere(chapter) && !c.virtual && c.lat != null && c.lng != null ? { lat: round(c.lat), lng: round(c.lng) } : null,
    };
  });
}

/** Featured clubs whose announcement bar is on, with their meetings: one read of the clubs, then only theirs. */
export async function bannerChapters(): Promise<ChapterWithMeetings[]> {
  const rows = (await store().chapters()).filter((c) => c.featured && c.banner_on !== false && c.setup_done !== false);
  return rows.length ? (await assembleMany(rows)).map(forEveryone) : [];
}

export async function rawChapter(slug: string) {
  return store().chapterBySlug(slug);
}

/** Returns the chapter with its private bits if the organizer key is right, otherwise null. */
export async function authorizeOrganizer(slug: string, key: string): Promise<OrganizerView | null> {
  const c = await store().chapterBySlug(slug);
  if (!c || !keyMatches(c, key)) return null;
  return organizerViewFor(slug);
}

/** Gives a club a new web address. The old one redirects for good. */
export async function renameClubAddress(chapterId: string, slug: string) {
  return store().renameChapter(chapterId, slug);
}

export async function updateClub(chapterId: string, patch: ChapterPatch) {
  await store().updateChapter(chapterId, patch);
}

/** The apps members connected hear about a club's meetings as they change. Imported here because connections.ts reads this file. */
async function tellApps(chapterId: string) {
  (await import("./connections")).trackClubDates(chapterId);
}

export async function saveMeeting(
  chapterId: string,
  m: {
    number: number;
    date: string;
    book_title: string | null;
    book_author: string | null;
    book_cover_url: string | null;
    date_precision?: Meeting["date_precision"];
  },
) {
  await store().upsertMeeting({ chapter_id: chapterId, ...m });
  await tellApps(chapterId);
}

/**
 * Puts a club's pasted-in past books in place: removes the given earlier imports,
 * inserts the new rows (already numbered), and moves the given upcoming meetings
 * to follow them. Upcoming meetings move through temporary numbers so the
 * (chapter, number) unique key never clashes.
 */
export async function placeHistory(
  chapterId: string,
  o: { remove: number[]; rows: NewMeeting[]; move: { from: number; to: number }[] },
) {
  const s = store();
  for (const n of o.remove) await s.deleteMeeting(chapterId, n);
  const TEMP = 100000;
  for (const m of o.move) await s.renumberMeeting(chapterId, m.from, m.from + TEMP);
  await s.insertMeetings(o.rows.map((r) => ({ chapter_id: chapterId, ...r })));
  for (const m of o.move) await s.renumberMeeting(chapterId, m.from + TEMP, m.to);
  await tellApps(chapterId);
}

export async function removeMeeting(chapterId: string, number: number) {
  await store().deleteMeeting(chapterId, number);
  await tellApps(chapterId);
}

/** A cancelled meeting (Jordan, 11 Dec): it comes off the calendar and the meetings after it move down a
 *  number, so the club's numbering has no gap. Deleted after the number below is free, one at a time. */
export async function cancelMeetingRow(chapterId: string, number: number, later: number[]) {
  const s = store();
  await s.deleteMeeting(chapterId, number);
  for (const n of [...later].sort((a, b) => a - b)) await s.renumberMeeting(chapterId, n, n - 1);
  await tellApps(chapterId);
}
