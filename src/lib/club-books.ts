import "server-only";
/**
 * How the catalog grows: every book a club on Read Upstream adds, as a meeting (read or scheduled), a pasted-in
 * reading history or a member's proposal, joins the catalog on its own. Books already on a best-book list get a
 * "Read Upstream clubs" mark; books that aren't get a catalog entry and a book page of their own.
 *
 * Nothing to keep in sync: the club books are worked out from the club records each time. Facts (year, pages,
 * cover, subjects) come from Open Library and are cached in public.book_lookups, filled in the background.
 *
 * Only clubs that have earned a place on the shared pages feed the catalog (see "Shared pages" in db.ts), and a
 * title from a club that joined after that rule gets a book page only once Open Library finds it, so a made-up
 * title never becomes a page (Jordan, 10 Dec).
 */
import { cache } from "react";
import { BOOKS, bookByTitle, bookCover, slugify, titleKey, type Book } from "@/lib/books";
import { coverFromIsbn } from "@/lib/covers";
import { CLUB_READS } from "@/data/club-reads";
import { cachedTrustedChapters, loadLocal, serviceClient } from "@/lib/db";
import { clubFacts, genreFromSubjects, type Facts } from "@/lib/catalog-facts";
import { CLUB_BOOK_FACTS, CLUB_BOOK_GENRES } from "@/data/club-book-guides";

export type ClubBook = {
  key: string;
  slug: string;
  t: string;
  a: string;
  y: number | null;
  pages: number | null;
  cover: string | null;
  genre: string | null;
  subjects: string[];
  olWork: string | null;
  /** How many clubs added it. */
  clubs: number;
  /** When a club first added it (YYYY-MM-DD), for "newest" ordering. */
  added: string;
};

type Seen = { t: string; a: string; cover: string | null; club: string; date: string; vouched?: boolean };

type Lookup = {
  key: string;
  found: boolean;
  ol_work: string | null;
  year: number | null;
  pages: number | null;
  cover_id: number | null;
  subjects: string[] | null;
  looked_up_at: string;
};

async function proposalTitles(): Promise<Seen[]> {
  const db = serviceClient();
  if (db) {
    const { data, error } = await db.from("proposals").select("title, author, cover_url, chapter_id, created_at").neq("status", "removed");
    if (error) {
      console.error("club-books proposals", error.message);
      return [];
    }
    return (data ?? []).map((p) => ({ t: p.title, a: p.author ?? "", cover: p.cover_url, club: p.chapter_id, date: String(p.created_at).slice(0, 10) }));
  }
  const l = await loadLocal();
  return (l.proposals ?? [])
    .filter((p) => p.status !== "removed")
    .map((p) => ({ t: p.title, a: p.author ?? "", cover: p.cover_url, club: p.chapter_id, date: p.created_at.slice(0, 10) }));
}

async function lookups(keys: string[]): Promise<Map<string, Lookup>> {
  const db = serviceClient();
  const out = new Map<string, Lookup>();
  if (!db || !keys.length) return out;
  for (let i = 0; i < keys.length; i += 200) {
    const { data, error } = await db.from("book_lookups").select("*").in("key", keys.slice(i, i + 200));
    if (error) {
      console.error("book_lookups", error.message); // before migration 0014
      return out;
    }
    for (const r of (data ?? []) as Lookup[]) out.set(r.key, r);
  }
  return out;
}

const tidy = (s: string) => s.replace(/\s+/g, " ").trim();

/** Every book clubs have added: the ones already in the catalog (by id) and the new ones. */
export const clubCatalog = cache(async (): Promise<{ listed: Set<number>; added: ClubBook[]; pending: Seen[] }> => {
  const seen: Seen[] = [];
  const chapters = await cachedTrustedChapters().catch(() => []);
  const vouched = new Map(chapters.map((x) => [x.chapter.id, x.approved]));
  for (const { chapter: c, approved } of chapters)
    for (const m of c.meetings)
      if (m.book_title) seen.push({ t: m.book_title, a: m.book_author ?? "", cover: m.book_cover_url, club: c.id, date: m.date, vouched: approved });
  for (const r of CLUB_READS) seen.push({ t: r.t, a: r.a, cover: bookCover(r.t, r.cover), club: r.club, date: `${r.year}-01-01`, vouched: true });
  for (const p of await proposalTitles().catch(() => [])) if (vouched.has(p.club)) seen.push({ ...p, vouched: vouched.get(p.club) });

  const listed = new Set<number>();
  const groups = new Map<string, Seen[]>();
  for (const s of seen) {
    const t = tidy(s.t);
    if (t.length < 2) continue;
    const hit = bookByTitle(t);
    if (hit) {
      listed.add(hit.id);
      continue;
    }
    const k = titleKey(t);
    if (!k) continue;
    groups.set(k, [...(groups.get(k) ?? []), { ...s, t }]);
  }

  const found = await lookups([...groups.keys()]).catch(() => new Map<string, Lookup>());
  const taken = new Set(BOOKS.map((b) => b.slug));
  const added: ClubBook[] = [];
  const pending: Seen[] = [];
  for (const k of [...groups.keys()].sort()) {
    const g = groups.get(k)!;
    const first = [...g].sort((x, y) => x.date.localeCompare(y.date))[0];
    const withAuthor = g.find((s) => s.a.trim()) ?? first;
    const t = first.t;
    const a = tidy(withAuthor.a);
    let slug = slugify(t) || `club-book`;
    if (taken.has(slug) && a) slug = `${slug}-${slugify(a.split(/,| and /)[0].split(" ").pop() ?? "")}`;
    let n = 2;
    const base = slug;
    while (taken.has(slug)) slug = `${base}-${n++}`;
    taken.add(slug);
    const l = found.get(k);
    if (!l) pending.push({ ...first, a });
    const ok = l?.found ? l : null;
    if (!ok && !g.some((s) => s.vouched)) continue; // a title Open Library doesn't know, from a newer club: no page
    const subjects = ok?.subjects ?? [];
    const fix = CLUB_BOOK_FACTS[slug] ?? {};
    added.push({
      key: k,
      slug,
      t,
      a,
      y: fix.y ?? ok?.year ?? null,
      pages: fix.pages ?? ok?.pages ?? null,
      cover: g.find((s) => s.cover)?.cover ?? (ok?.cover_id ? `https://covers.openlibrary.org/b/id/${ok.cover_id}-M.jpg` : null) ?? coverFromIsbn(fix.isbn) ?? fix.cover ?? null,
      genre: CLUB_BOOK_GENRES[slug] ?? genreFromSubjects(subjects),
      subjects,
      olWork: ok?.ol_work ?? null,
      clubs: new Set(g.map((s) => s.club)).size,
      added: first.date,
    });
  }
  return { listed, added, pending };
});

/** The page for a book a meeting read: its catalog page, else the club book page, else none (a title with no page yet). */
export async function bookPageForTitle(title: string | null | undefined): Promise<string | null> {
  if (!title) return null;
  const hit = bookByTitle(tidy(title));
  if (hit) return `/books/${hit.slug}`;
  const k = titleKey(tidy(title));
  const club = (await clubCatalog().catch(() => null))?.added.find((b) => b.key === k);
  return club ? `/books/${club.slug}` : null;
}

export async function clubBookBySlug(slug: string) {
  return (await clubCatalog()).added.find((b) => b.slug === slug) ?? null;
}

/** A club book as a catalog row, so the catalog and book pages can treat it like any other book. */
export function clubBookRow(c: ClubBook, id: number): Book {
  return { id, t: c.t, a: c.a, y: c.y, l: [], slug: c.slug };
}

export function clubBookFacts(c: ClubBook): Facts {
  return clubFacts({ y: c.y, pages: c.pages, genre: c.genre, subjects: c.subjects });
}

// ---------- Open Library lookups ----------

const UA = "ReadUpstream/1.0 (+https://readupstream.org)";

async function lookUp(s: Seen): Promise<Omit<Lookup, "looked_up_at">> {
  const key = titleKey(s.t);
  const params = new URLSearchParams({
    title: s.t,
    limit: "1",
    fields: "key,first_publish_year,number_of_pages_median,cover_i,subject",
  });
  if (s.a) params.set("author", s.a.split(/,| and | & /)[0]);
  const res = await fetch(`https://openlibrary.org/search.json?${params}`, {
    headers: { "User-Agent": UA, Accept: "application/json" },
    signal: AbortSignal.timeout(6000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Open Library ${res.status}`);
  const doc = ((await res.json()) as { docs?: Record<string, unknown>[] }).docs?.[0];
  if (!doc) return { key, found: false, ol_work: null, year: null, pages: null, cover_id: null, subjects: null };
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.round(v) : null);
  return {
    key,
    found: true,
    ol_work: typeof doc.key === "string" ? doc.key.replace("/works/", "") : null,
    year: num(doc.first_publish_year),
    pages: num(doc.number_of_pages_median),
    cover_id: num(doc.cover_i),
    subjects: Array.isArray(doc.subject) ? (doc.subject as unknown[]).filter((x): x is string => typeof x === "string").slice(0, 25) : null,
  };
}

/**
 * Look up club books Open Library hasn't been asked about yet. Best effort: run it after a response
 * (next/server `after`) or from the daily cron. Books it can't find are asked again after 30 days.
 */
export async function refreshClubBookLookups(max = 8) {
  const db = serviceClient();
  if (!db) return { looked: 0 };
  const { pending } = await clubCatalog();
  const { data: stale } = await db
    .from("book_lookups")
    .select("key")
    .eq("found", false)
    .lt("looked_up_at", new Date(Date.now() - 30 * 864e5).toISOString())
    .limit(max);
  const staleKeys = new Set((stale ?? []).map((r) => r.key as string));
  const { added } = await clubCatalog();
  const retry = added.filter((b) => staleKeys.has(b.key)).map((b) => ({ t: b.t, a: b.a, cover: null, club: "", date: b.added }));
  const todo = [...pending, ...retry].slice(0, max);
  const rows: Lookup[] = [];
  await Promise.all(
    todo.map(async (s) => {
      try {
        rows.push({ ...(await lookUp(s)), looked_up_at: new Date().toISOString() });
      } catch (e) {
        console.error("book lookup", s.t, (e as Error).message);
      }
    }),
  );
  if (rows.length) {
    const { error } = await db.from("book_lookups").upsert(rows, { onConflict: "key" });
    if (error) console.error("book_lookups upsert", error.message);
  }
  return { looked: rows.length };
}
