import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { randomBytes, randomUUID } from "crypto";
import { hashKey, keyMatches, serviceClient } from "./db";
import { currentPerson } from "./members";
import { MARATHONS, type Marathon } from "./marathons";
import type { OwnBook } from "./book-marathon";
import { bookByTitle, coverFor } from "./books";
import { cachedCover, foundCover } from "./covers";
import { CHAPERONE_HELPS, eventSpan, firstName, type RosterEntry, type Answer, type EventDetails, type Visibility, type Where, type EventPrivate, type Help, type PublicEvent, type Response } from "./marathon-event-types";

/**
 * Read-a-thon invites. Supabase on Vercel (tables from migration 0005); locally, with
 * no Supabase keys, a JSON file in .data/ so the site runs with zero setup.
 */

type EventRow = {
  id: string;
  slug: string;
  marathon_id: string;
  details: EventDetails;
  private: EventPrivate;
  final_date: string | null;
  organizer_key_hash: string;
  creator_ip_hash: string | null;
  created_at: string;
  /** The signed-in account that organizes it (migration 0028). */
  organizer_id?: string | null;
  /** Migration 0027: shown on the Read-a-thons page and map; private ones only by town. */
  listed?: boolean;
  is_private?: boolean;
  lat?: number | null;
  lng?: number | null;
};
type ResponseRow = {
  id: string;
  event_id: string;
  name: string;
  contact: string;
  adults: number;
  /** One entry per kid; only the length is used. Replies before 22 Dec 2026 hold a first name, which never leaves the
   *  server; newer ones are empty objects. */
  kids: { name?: string; strength?: number }[];
  dates: Record<string, Answer>;
  helps: Help[];
  food_needs: string | null;
  note: string | null;
  ip_hash: string | null;
  /** The account that replied, if signed in (migration 0053). Never leaves the server. */
  person_id?: string | null;
  created_at: string;
};
type Local = { events: EventRow[]; responses: ResponseRow[] };

const LOCAL_PATH = path.join(process.cwd(), ".data", "marathon-events.json");
async function loadLocal(): Promise<Local> {
  try {
    return JSON.parse(await fs.readFile(LOCAL_PATH, "utf8"));
  } catch {
    return { events: [], responses: [] };
  }
}
let chain: Promise<unknown> = Promise.resolve();
function mutateLocal<T>(fn: (l: Local) => T): Promise<T> {
  const next = chain.then(async () => {
    const l = await loadLocal();
    const r = fn(l);
    await fs.mkdir(path.dirname(LOCAL_PATH), { recursive: true });
    await fs.writeFile(LOCAL_PATH, JSON.stringify(l, null, 2));
    return r;
  });
  chain = next.catch(() => {});
  return next;
}

function must<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

/** The private organizer key, or being signed in as the account that organizes it. */
async function canOrganize(e: EventRow, key: string) {
  if (keyMatches(e, key)) return true;
  if (!e.organizer_id) return false;
  return (await currentPerson())?.id === e.organizer_id;
}

async function eventBySlug(slug: string): Promise<EventRow | null> {
  const db = serviceClient();
  if (db) return must(await db.from("marathon_events").select("*").eq("slug", slug).maybeSingle());
  return (await loadLocal()).events.find((e) => e.slug === slug) ?? null;
}

function toPublic(e: EventRow): PublicEvent {
  return {
    slug: e.slug,
    details: e.details,
    finalDate: e.final_date,
    address: e.final_date ? e.private.address || null : null,
    createdAt: e.created_at,
  };
}

function toResponse(r: ResponseRow): Response {
  return {
    id: r.id,
    name: r.name,
    contact: r.contact,
    adults: r.adults,
    kids: r.kids?.length ?? 0,
    dates: r.dates ?? {},
    helps: r.helps ?? [],
    foodNeeds: r.food_needs,
    note: r.note,
    createdAt: r.created_at,
  };
}

export async function getEvent(slug: string): Promise<PublicEvent | null> {
  const e = await eventBySlug(slug);
  return e ? toPublic(e) : null;
}

/**
 * The invite as families see it, plus who's replied: first names, how many kids, chaperones and date answers
 * (Jordan, 12 Dec; a count instead of kids' names, 22 Dec). Contact details, notes and food needs never leave the organizer view.
 */
export async function getInvite(slug: string): Promise<PublicEvent | null> {
  const e = await eventBySlug(slug);
  if (!e) return null;
  const db = serviceClient();
  const rows: Pick<ResponseRow, "name" | "kids" | "helps" | "dates" | "created_at">[] = db
    ? must(await db.from("marathon_responses").select("name, kids, helps, dates, created_at").eq("event_id", e.id).order("created_at"))
    : (await loadLocal()).responses.filter((r) => r.event_id === e.id);
  const roster: RosterEntry[] = rows.map((r) => ({
    name: firstName(r.name),
    kids: r.kids?.length ?? 0,
    chaperone: (r.helps ?? []).some((h) => (CHAPERONE_HELPS as readonly string[]).includes(h)),
    secondNight: (r.helps ?? []).includes("secondNight"),
    dates: r.dates ?? {},
  }));
  const chaperoneSignups = rows.filter(
    (r) => (r.helps ?? []).some((h) => (CHAPERONE_HELPS as readonly string[]).includes(h)) && !(e.final_date && r.dates?.[e.final_date] === "no"),
  ).length;
  return { ...toPublic(e), chaperoneSignups, roster };
}

/** Deletes the read-a-thon and its replies (they cascade), if the organizer key is right. */
export async function deleteEvent(slug: string, key: string): Promise<boolean> {
  const e = await eventBySlug(slug);
  if (!e || !(await canOrganize(e, key))) return false;
  const db = serviceClient();
  if (db) must(await db.from("marathon_events").delete().eq("id", e.id));
  else
    await mutateLocal((l) => {
      l.events = l.events.filter((x) => x.id !== e.id);
      l.responses = l.responses.filter((r) => r.event_id !== e.id);
    });
  return true;
}

export const MAX_EVENTS_PER_DAY = 5;

export async function createEvent(input: {
  baseSlug: string;
  details: EventDetails;
  priv: EventPrivate;
  /** Set when the organizer set the date outright instead of proposing options. */
  finalDate?: string | null;
  ipHash: string;
  where: Where;
}): Promise<{ slug: string; key: string } | "rate_limited"> {
  const db = serviceClient();
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  if (db) {
    const { count } = await db
      .from("marathon_events")
      .select("id", { count: "exact", head: true })
      .eq("creator_ip_hash", input.ipHash)
      .gte("created_at", since);
    if ((count ?? 0) >= MAX_EVENTS_PER_DAY) return "rate_limited";
  }
  const key = randomBytes(12).toString("base64url");
  const me = await currentPerson();
  for (let i = 1; i <= 50; i++) {
    const slug = i === 1 ? input.baseSlug : `${input.baseSlug}-${i}`;
    const row = {
      slug,
      marathon_id: input.details.marathonId,
      details: input.details,
      private: input.priv,
      final_date: input.finalDate ?? null,
      organizer_key_hash: hashKey(key),
      creator_ip_hash: input.ipHash,
      ...(me ? { organizer_id: me.id } : {}),
      ...whereRow(input.where),
    };
    if (db) {
      const { error } = await db.from("marathon_events").insert(row);
      if (error?.code === "23505") continue;
      if (error) throw new Error(error.message);
      return { slug, key };
    }
    const ok = await mutateLocal((l) => {
      if (l.events.some((e) => e.slug === slug)) return false;
      l.events.push({ ...row, id: randomUUID(), created_at: new Date().toISOString() });
      return true;
    });
    if (ok) return { slug, key };
  }
  throw new Error("Could not find a free address for this read-a-thon.");
}

export type OrganizerEvent = PublicEvent & {
  priv: EventPrivate;
  responses: Response[];
  visibility: Visibility;
  /** The signed-in viewer is the account that organizes it: no private link needed (Jordan, 12 Dec). */
  onMyAccount: boolean;
};

function visibilityOf(e: EventRow): Visibility {
  return !e.listed ? "hidden" : e.is_private ? "private" : "listed";
}

function whereRow(w: Where) {
  return { listed: w.visibility !== "hidden", is_private: w.visibility === "private", lat: w.lat, lng: w.lng };
}

/** The event with its private parts and replies, if the organizer key is right. */
export async function organizerEvent(slug: string, key: string): Promise<OrganizerEvent | null> {
  const e = await eventBySlug(slug);
  if (!e || !(await canOrganize(e, key))) return null;
  const db = serviceClient();
  const rows: ResponseRow[] = db
    ? must(await db.from("marathon_responses").select("*").eq("event_id", e.id).order("created_at"))
    : (await loadLocal()).responses.filter((r) => r.event_id === e.id);
  const onMyAccount = Boolean(e.organizer_id) && (await currentPerson())?.id === e.organizer_id;
  return { ...toPublic(e), address: e.private.address || null, priv: e.private, responses: rows.map(toResponse), visibility: visibilityOf(e), onMyAccount };
}

/** The signed-in person organizes this read-a-thon through their account (for the invite page's organizer bar). */
export async function organizesEvent(slug: string): Promise<boolean> {
  const e = await eventBySlug(slug);
  if (!e?.organizer_id) return false;
  return (await currentPerson())?.id === e.organizer_id;
}

export async function updateEvent(
  slug: string,
  key: string,
  patch: { details?: EventDetails; priv?: EventPrivate; finalDate?: string | null; where?: Where },
): Promise<boolean> {
  const e = await eventBySlug(slug);
  if (!e || !(await canOrganize(e, key))) return false;
  const row: Partial<EventRow> & { updated_at?: string } = {};
  if (patch.details) row.details = patch.details;
  if (patch.priv) row.private = patch.priv;
  if (patch.finalDate !== undefined) row.final_date = patch.finalDate;
  if (patch.where) {
    // Keep the old map point if the town lookup found nothing this time.
    const w = { ...patch.where, lat: patch.where.lat ?? e.lat ?? null, lng: patch.where.lng ?? e.lng ?? null };
    Object.assign(row, whereRow(w));
  }
  const db = serviceClient();
  if (db) {
    must(await db.from("marathon_events").update({ ...row, updated_at: new Date().toISOString() }).eq("id", e.id));
  } else {
    await mutateLocal((l) => {
      const x = l.events.find((y) => y.id === e.id);
      if (x) Object.assign(x, row);
    });
  }
  return true;
}

export type NewResponse = Omit<Response, "id" | "createdAt">;

/** `personId`: the signed-in account replying, so the apps it connected hear when the date changes. */
export async function addResponse(slug: string, r: NewResponse, ipHash: string, personId: string | null = null): Promise<"ok" | "missing" | "rate_limited"> {
  const e = await eventBySlug(slug);
  if (!e) return "missing";
  const row = {
    event_id: e.id,
    name: r.name,
    contact: r.contact,
    adults: r.adults,
    kids: Array.from({ length: r.kids }, () => ({})),
    dates: r.dates,
    helps: r.helps,
    food_needs: r.foodNeeds,
    note: r.note,
    ip_hash: ipHash,
    ...(personId ? { person_id: personId } : {}),
  };
  const db = serviceClient();
  if (db) {
    const since = new Date(Date.now() - 3600 * 1000).toISOString();
    const { count } = await db
      .from("marathon_responses")
      .select("id", { count: "exact", head: true })
      .eq("ip_hash", ipHash)
      .gte("created_at", since);
    if ((count ?? 0) >= 20) return "rate_limited";
    must(await db.from("marathon_responses").insert(row));
    return "ok";
  }
  await mutateLocal((l) => {
    l.responses.push({ ...row, id: randomUUID(), created_at: new Date().toISOString() });
  });
  return "ok";
}

export async function removeResponse(slug: string, key: string, id: string): Promise<boolean> {
  const e = await eventBySlug(slug);
  if (!e || !(await canOrganize(e, key))) return false;
  const db = serviceClient();
  if (db) must(await db.from("marathon_responses").delete().eq("id", id).eq("event_id", e.id));
  else await mutateLocal((l) => void (l.responses = l.responses.filter((r) => !(r.id === id && r.event_id === e.id))));
  return true;
}

export type ListedMarathonEvent = {
  /** null for a private event: never link to it. */
  slug: string | null;
  marathonId: string;
  /** A searched book (marathonId "own"). */
  book?: OwnBook;
  title: string;
  /** "Private group" for a private event. */
  group: string;
  town: string;
  lat: number | null;
  lng: number | null;
  /** YYYY-MM-DD: the set date, or the earliest date option while the date is pending. */
  startDate: string;
  /** Every date option while the group is still picking; just the set date once it's chosen. */
  dateOptions: string[];
  datePending: boolean;
  days: number;
  isPrivate: boolean;
  /** Only the month is settled. */
  monthOnly: boolean;
};

type ListedRow = EventRow;

function addDays(iso: string, n: number) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/**
 * Upcoming read-a-thons from the invites organizers made, for the homepage map and
 * /read-a-thons. Includes ones whose date is still being picked. Private ones keep
 * their town but lose their name and link. Returns [] if the listing columns
 * (migration 0027) aren't there yet.
 */
export async function listedMarathonEvents(): Promise<ListedMarathonEvent[]> {
  let rows: ListedRow[] = [];
  try {
    const db = serviceClient();
    if (db) {
      const { data, error } = await db
        .from("marathon_events")
        .select("slug, marathon_id, details, final_date, is_private, lat, lng")
        .eq("listed", true);
      if (error) return [];
      rows = (data ?? []) as ListedRow[];
    } else {
      rows = (await loadLocal()).events.filter((e) => e.listed);
    }
  } catch {
    return [];
  }
  const today = new Date().toISOString().slice(0, 10);
  const titles = new Map(MARATHONS.map((m) => [m.id, m.title]));
  return rows
    .flatMap((e): ListedMarathonEvent[] => {
      const isPrivate = Boolean(e.is_private);
      const days = eventSpan(e.details);
      const options = e.final_date ? [e.final_date] : [...(e.details.dates ?? [])].sort();
      // Drop options that are already over; a pending event with none left is gone.
      const live = options.filter((d) => addDays(d, days - 1) >= addDays(today, -1));
      if (!live.length) return [];
      return [{
        slug: isPrivate ? null : e.slug,
        marathonId: e.marathon_id,
        book: e.details.book,
        title: titles.get(e.marathon_id) ?? e.details.book?.title ?? e.marathon_id,
        group: isPrivate ? "Private group" : e.details.group,
        town: e.details.town,
        lat: typeof e.lat === "number" ? e.lat : null,
        lng: typeof e.lng === "number" ? e.lng : null,
        startDate: live[0],
        dateOptions: live,
        datePending: !e.final_date,
        days,
        isPrivate,
        monthOnly: Boolean(e.details.monthOnly),
      }];
    })
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
}

/**
 * While families are still weighing in on the options, listings show only the month, or the months the options span:
 * "Date to be picked · January 2027", "Date to be picked · January or February 2027" (Jordan, 11 Dec). Shared by the
 * homepage and /read-a-thons.
 */
export function pendingLabel(options: string[], days = 1) {
  const sorted = [...options].sort();
  const first = sorted[0];
  const last = addDays(sorted[sorted.length - 1], days - 1);
  const month = (iso: string, year: boolean) =>
    new Date(`${iso.slice(0, 7)}-15T12:00:00Z`).toLocaleDateString("en-US", { month: "long", ...(year ? { year: "numeric" } : {}), timeZone: "UTC" });
  if (first.slice(0, 7) === last.slice(0, 7)) return `Date to be picked · ${month(first, true)}`;
  const sameYear = first.slice(0, 4) === last.slice(0, 4);
  return `Date to be picked · ${month(first, !sameYear)} or ${month(last, true)}`;
}

/** Opening a valid organizer link while signed in ties the marathon to that account, if nobody has it yet. */
export async function claimEvent(slug: string, key: string, personId: string) {
  const e = await eventBySlug(slug);
  if (!e || e.organizer_id || !keyMatches(e, key)) return;
  const db = serviceClient();
  if (db) {
    const { error } = await db.from("marathon_events").update({ organizer_id: personId }).eq("id", e.id).is("organizer_id", null);
    if (error) console.error("claimEvent", error.message); // before migration 0028
    return;
  }
  await mutateLocal((l) => {
    const x = l.events.find((y) => y.id === e.id);
    if (x && !x.organizer_id) x.organizer_id = personId;
  });
}

export type MyMarathon = {
  slug: string;
  marathonId: string;
  /** A searched book (marathonId "own"). */
  book?: OwnBook;
  title: string;
  group: string;
  town: string;
  dates: string[];
  finalDate: string | null;
  days: number;
  monthOnly: boolean;
};

/** Marathons a person organizes, soonest first, for My Events. */
export async function marathonsOrganizedBy(personId: string): Promise<MyMarathon[]> {
  let rows: EventRow[] = [];
  const db = serviceClient();
  if (db) {
    const { data, error } = await db.from("marathon_events").select("*").eq("organizer_id", personId);
    if (error) {
      console.error("marathonsOrganizedBy", error.message); // before migration 0028
      return [];
    }
    rows = (data ?? []) as EventRow[];
  } else {
    rows = (await loadLocal()).events.filter((e) => e.organizer_id === personId);
  }
  const titles = new Map(MARATHONS.map((m) => [m.id, m.title]));
  return rows
    .map((e) => ({
      slug: e.slug,
      marathonId: e.marathon_id,
      book: e.details.book,
      title: titles.get(e.marathon_id) ?? e.details.book?.title ?? "Read-a-thon",
      group: e.details.group,
      town: e.details.town ?? "",
      dates: e.details.dates ?? [],
      finalDate: e.final_date,
      days: eventSpan(e.details),
      monthOnly: Boolean(e.details.monthOnly),
    }))
    .sort((a, b) => (a.finalDate ?? [...a.dates].sort()[0] ?? "9999").localeCompare(b.finalDate ?? [...b.dates].sort()[0] ?? "9999"));
}

/** A read-a-thon book's cover: its own found cover (scripture art included), else the catalog book's
 *  (newest edition), else Open Library then Google Books (cached a month). */
export async function marathonCover(m: Pick<Marathon, "id" | "title" | "tradition" | "shelf">) {
  const found = foundCover(`m:${m.id}`);
  if (found) return found.u;
  const b = bookByTitle(m.title);
  const known = b ? coverFor(b) : null;
  if (known) return known;
  if (m.shelf === "Scripture") return null;
  return cachedCover(m.title, m.tradition);
}

/** Every popular read-a-thon book's cover, by id, for the book chooser on the invite form. */
export async function popularCovers(): Promise<Record<string, string | null>> {
  return Object.fromEntries(await Promise.all(MARATHONS.map(async (m) => [m.id, await marathonCover(m).catch(() => null)] as const)));
}

/**
 * Read-a-thons that have happened, by the book read: every invite whose date was set and has passed, listed or
 * not, private or not. Only the count leaves this function, never a group, town or link. For the read-count
 * badges on covers (src/lib/read-counts.ts).
 */
export async function heldReadathonBooks(): Promise<{ title: string; date: string }[]> {
  let rows: Pick<EventRow, "marathon_id" | "details" | "final_date">[] = [];
  const db = serviceClient();
  if (db) {
    const { data, error } = await db.from("marathon_events").select("marathon_id, details, final_date").not("final_date", "is", null);
    if (error) throw new Error(error.message);
    rows = data ?? [];
  } else rows = (await loadLocal()).events;
  const today = new Date().toISOString().slice(0, 10);
  const titles = new Map(MARATHONS.map((m) => [m.id, m.title]));
  return rows.flatMap((e) => {
    // A popular read-a-thon by its id, or a book the organizer searched for (stored on the invite).
    const title = titles.get(e.marathon_id) ?? e.details?.book?.title;
    return title && e.final_date && e.final_date < today ? [{ title, date: e.final_date }] : [];
  });
}

/** For My Events: how many families have replied to each read-a-thon a person organizes, and how many
 *  readers they're bringing (adults and kids), keyed by slug. */
export async function replyCountsFor(personId: string): Promise<Record<string, { families: number; readers: number }>> {
  const db = serviceClient();
  let events: Pick<EventRow, "id" | "slug">[];
  let rows: Pick<ResponseRow, "event_id" | "adults" | "kids">[];
  if (db) {
    const { data, error } = await db.from("marathon_events").select("id, slug").eq("organizer_id", personId);
    if (error) return {};
    events = (data ?? []) as Pick<EventRow, "id" | "slug">[];
    if (!events.length) return {};
    rows = must(await db.from("marathon_responses").select("event_id, adults, kids").in("event_id", events.map((e) => e.id)));
  } else {
    const l = await loadLocal();
    events = l.events.filter((e) => e.organizer_id === personId);
    const ids = new Set(events.map((e) => e.id));
    rows = l.responses.filter((r) => ids.has(r.event_id));
  }
  const out: Record<string, { families: number; readers: number }> = {};
  for (const e of events) {
    const mine = rows.filter((r) => r.event_id === e.id);
    out[e.slug] = { families: mine.length, readers: mine.reduce((n, r) => n + (r.adults ?? 0) + (r.kids?.length ?? 0), 0) };
  }
  return out;
}

/** A read-a-thon as its organizer's and guests' connected apps hear about it. */
export type PersonMarathon = { id: string; role: "organizer" | "guest"; event: PublicEvent };

/** Every read-a-thon a person organizes, or replied to while signed in. */
export async function marathonsOf(personId: string): Promise<PersonMarathon[]> {
  const db = serviceClient();
  let mine: EventRow[];
  let joined: EventRow[];
  if (db) {
    const [own, replies] = await Promise.all([
      db.from("marathon_events").select("*").eq("organizer_id", personId),
      db.from("marathon_responses").select("marathon_events(*)").eq("person_id", personId),
    ]);
    mine = must(own) as EventRow[];
    joined = (must(replies) as unknown as { marathon_events: EventRow | null }[]).flatMap((r) => r.marathon_events ?? []);
  } else {
    const l = await loadLocal();
    const ids = new Set(l.responses.filter((r) => r.person_id === personId).map((r) => r.event_id));
    mine = l.events.filter((e) => e.organizer_id === personId);
    joined = l.events.filter((e) => ids.has(e.id));
  }
  const out = new Map<string, PersonMarathon>();
  for (const e of joined) out.set(e.id, { id: e.id, role: "guest", event: toPublic(e) });
  for (const e of mine) out.set(e.id, { id: e.id, role: "organizer", event: toPublic(e) });
  return [...out.values()];
}

/** The accounts a read-a-thon's date matters to: its organizer, and everyone who replied signed in. */
export async function peopleIn(slug: string): Promise<string[]> {
  const e = await eventBySlug(slug);
  if (!e) return [];
  const db = serviceClient();
  const rows: Pick<ResponseRow, "person_id">[] = db
    ? must(await db.from("marathon_responses").select("person_id").eq("event_id", e.id).not("person_id", "is", null))
    : (await loadLocal()).responses.filter((r) => r.event_id === e.id);
  return Array.from(new Set([e.organizer_id, ...rows.map((r) => r.person_id)].filter((x): x is string => Boolean(x))));
}

/** Which of these read-a-thons still exist. */
export async function existingMarathons(ids: string[]): Promise<Set<string>> {
  if (!ids.length) return new Set();
  const db = serviceClient();
  const rows: { id: string }[] = db ? must(await db.from("marathon_events").select("id").in("id", ids)) : (await loadLocal()).events.filter((e) => ids.includes(e.id));
  return new Set(rows.map((r) => r.id));
}
