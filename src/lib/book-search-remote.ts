import "server-only";
import { coverFromId } from "@/lib/covers";
import { mergeFound, type Candidate } from "@/lib/book-search";
import { bookByTitle } from "@/lib/books";
import { enrichmentFor } from "@/lib/book-enrichment";

const DAY = 60 * 60 * 24;
const UA = { "User-Agent": "ReadUpstream/1.0 (readupstream.org)" };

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
async function openLibrary(q: string): Promise<Candidate[]> {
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
async function googleBooks(q: string): Promise<Candidate[]> {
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

/** Books matching a query from Open Library and Google Books, asked at the same time, merged one row per book. */
export async function searchBeyondCatalog(query: string, limit = 8) {
  const q = query.trim().slice(0, 100);
  if (q.length < 2) return [];
  const [ol, gb] = await Promise.all([openLibrary(q), googleBooks(q)]);
  return mergeFound(q, ol, gb, limit);
}

/**
 * About how many pages a book has, for sizing a read-a-thon: the catalog's Open Library count, else Open Library's
 * median across editions, else Google Books. Null when no source knows (the organizer types it in).
 */
export async function bookPages(title: string, author: string): Promise<number | null> {
  const known = bookByTitle(title);
  const own = known ? (enrichmentFor(known.id)?.pages ?? enrichmentFor(known.id)?.wdPages) : undefined;
  if (own) return own;
  try {
    const params = new URLSearchParams({ title, fields: "number_of_pages_median", limit: "3" });
    if (author) params.set("author", author);
    const res = await fetch(`https://openlibrary.org/search.json?${params}`, {
      headers: UA,
      signal: AbortSignal.timeout(4000),
      next: { revalidate: DAY },
    });
    if (res.ok) {
      const j = (await res.json()) as { docs?: { number_of_pages_median?: number }[] };
      const p = j.docs?.find((d) => d.number_of_pages_median)?.number_of_pages_median;
      if (p) return p;
    }
  } catch {}
  try {
    const params = new URLSearchParams({
      q: `intitle:"${title.replace(/"/g, "")}"${author ? ` inauthor:"${author.replace(/"/g, "")}"` : ""}`,
      maxResults: "5",
      printType: "books",
      fields: "items(volumeInfo(pageCount))",
    });
    if (process.env.GOOGLE_BOOKS_API_KEY) params.set("key", process.env.GOOGLE_BOOKS_API_KEY);
    const res = await fetch(`https://www.googleapis.com/books/v1/volumes?${params}`, {
      signal: AbortSignal.timeout(4000),
      next: { revalidate: DAY },
    });
    if (!res.ok) return null;
    const j = (await res.json()) as { items?: { volumeInfo?: { pageCount?: number } }[] };
    const counts = (j.items ?? []).map((i) => i.volumeInfo?.pageCount ?? 0).filter((n) => n > 0).sort((a, b) => a - b);
    return counts.length ? counts[Math.floor(counts.length / 2)] : null;
  } catch {
    return null;
  }
}
