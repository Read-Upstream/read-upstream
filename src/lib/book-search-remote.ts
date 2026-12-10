import "server-only";
import { coverFromId } from "@/lib/covers";
import { fold, matchScore, sameBookKey, type FoundBook } from "@/lib/book-search";

const DAY = 60 * 60 * 24;
const UA = { "User-Agent": "ReadUpstream/1.0 (readupstream.org)" };

/** Not the book itself: summaries, study guides and the like, unless that's what was asked for. */
const NOT_THE_BOOK = /\b(summary|summaries|study guide|sparknotes|cliffs ?notes|workbook|analysis of|notes on|quicklet|trivia|coloring book)\b/i;

type OlDoc = {
  title: string;
  subtitle?: string;
  author_name?: string[];
  first_publish_year?: number;
  cover_i?: number;
  edition_count?: number;
  readinglog_count?: number;
  language?: string[];
};

/** Open Library: the widest free catalog, ranked by its own relevance. Each query is cached for a day. */
async function openLibrary(q: string): Promise<(FoundBook & { pop: number })[]> {
  try {
    const params = new URLSearchParams({
      q,
      fields: "title,author_name,first_publish_year,cover_i,edition_count,readinglog_count,language",
      limit: "20",
    });
    const res = await fetch(`https://openlibrary.org/search.json?${params}`, {
      headers: UA,
      signal: AbortSignal.timeout(4000),
      next: { revalidate: DAY },
    });
    if (!res.ok) return [];
    const j = (await res.json()) as { docs?: OlDoc[] };
    return (j.docs ?? [])
      .filter((d) => d.title && d.author_name?.length)
      .filter((d) => !d.language || d.language.includes("eng"))
      .map((d) => ({
        title: d.title,
        author: d.author_name![0],
        year: d.first_publish_year,
        cover: coverFromId(d.cover_i, "S") ?? undefined,
        source: "ol" as const,
        pop: (d.edition_count ?? 0) + (d.readinglog_count ?? 0) / 10,
      }));
  } catch {
    return [];
  }
}

type GbItem = {
  volumeInfo?: {
    title?: string;
    authors?: string[];
    publishedDate?: string;
    ratingsCount?: number;
    language?: string;
    imageLinks?: { smallThumbnail?: string; thumbnail?: string };
  };
};

/** Google Books: newer and self-published books Open Library may lack. GOOGLE_BOOKS_API_KEY raises its daily limit. */
async function googleBooks(q: string): Promise<(FoundBook & { pop: number })[]> {
  try {
    const params = new URLSearchParams({
      q,
      maxResults: "20",
      printType: "books",
      langRestrict: "en",
      fields: "items(volumeInfo(title,authors,publishedDate,ratingsCount,language,imageLinks))",
    });
    if (process.env.GOOGLE_BOOKS_API_KEY) params.set("key", process.env.GOOGLE_BOOKS_API_KEY);
    const res = await fetch(`https://www.googleapis.com/books/v1/volumes?${params}`, {
      signal: AbortSignal.timeout(4000),
      next: { revalidate: DAY },
    });
    if (!res.ok) return [];
    const j = (await res.json()) as { items?: GbItem[] };
    return (j.items ?? [])
      .map((i) => i.volumeInfo ?? {})
      .filter((v) => v.title && v.authors?.length)
      .map((v) => {
        const img = v.imageLinks?.smallThumbnail ?? v.imageLinks?.thumbnail;
        const year = Number(v.publishedDate?.slice(0, 4));
        return {
          title: v.title!,
          author: v.authors![0],
          year: Number.isFinite(year) && year > 0 ? year : undefined,
          cover: img ? img.replace("http://", "https://").replace("&edge=curl", "") : undefined,
          source: "gb" as const,
          pop: v.ratingsCount ?? 0,
        };
      });
  } catch {
    return [];
  }
}

/**
 * Books matching a query from Open Library and Google Books, asked at the same time. One entry per book (the
 * editions of a book collapse into one, keeping the earliest year and the first cover found), best match first,
 * then the most read. Only books whose title or author actually match what was typed.
 */
export async function searchBeyondCatalog(query: string, limit = 8): Promise<FoundBook[]> {
  const q = query.trim().slice(0, 100);
  if (fold(q).length < 2) return [];
  const [ol, gb] = await Promise.all([openLibrary(q), googleBooks(q)]);
  const wantsGuides = NOT_THE_BOOK.test(q);
  const byKey = new Map<string, FoundBook & { pop: number; score: number; order: number }>();
  let order = 0;
  // Interleave so the top of each source's own ranking comes first.
  const merged = Array.from({ length: Math.max(ol.length, gb.length) }, (_, i) => [ol[i], gb[i]]).flat();
  for (const b of merged) {
    if (!b) continue;
    if (!wantsGuides && (NOT_THE_BOOK.test(b.title) || NOT_THE_BOOK.test(b.author))) continue;
    const score = matchScore(q, b.title, b.author);
    if (!score) continue;
    const key = sameBookKey(b.title, b.author);
    const had = byKey.get(key);
    if (!had) {
      byKey.set(key, { ...b, score, order: order++ });
      continue;
    }
    had.pop += b.pop;
    had.score = Math.max(had.score, score);
    if (b.year && (!had.year || b.year < had.year)) had.year = b.year;
    if (!had.cover && b.cover) had.cover = b.cover;
    // Prefer Open Library's cleaner title, without an edition's subtitle.
    if (b.source === "ol" && had.source === "gb") Object.assign(had, { title: b.title, author: b.author, source: "ol" });
  }
  return [...byKey.values()]
    .sort((x, y) => y.score - x.score || y.pop - x.pop || x.order - y.order)
    .slice(0, limit)
    .map(({ title, author, year, cover, source }) => ({ title, author, year, cover, source }));
}
