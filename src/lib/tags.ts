/**
 * Category tags: what a book is about, more specific than its genre. Every catalog book has 1 to 3
 * (src/data/book-tags.json, by book id, tagged by hand from title, author and Wikidata genres).
 * Books clubs read that aren't in the catalog, or that match the wrong catalog book by title,
 * are tagged in src/data/club-book-tags.json, by title.
 *
 * Each tag sits under one of the 12 genres in src/lib/genres.ts, so genre filters and reading mixes are unchanged.
 * A club's focus is the 3 tags that come up most across its books.
 */
import bookTags from "@/data/book-tags.json";
import clubBookTags from "@/data/club-book-tags.json";
import { bookByTitle, titleKey } from "@/lib/books";

export { TAGS, tagById, mixLabel, type Tag, type TagId } from "./tag-list";
import { TAGS, type Tag } from "./tag-list";

const BY_ID = new Map<string, Tag>(TAGS.map((t) => [t.id, t]));

const CATALOG = bookTags as Record<string, string[]>;
const CLUB = new Map(Object.entries(clubBookTags as Record<string, string[]>).map(([t, tags]) => [titleKey(t), tags]));

/** A catalog book's tags, by its id. */
export function tagsForId(id: number): Tag[] {
  return (CATALOG[String(id)] ?? []).flatMap((x) => BY_ID.get(x) ?? []);
}

/** A book's tags from its title: the club list first (it knows which book a club meant), then the catalog. */
export function tagsForTitle(title: string | null | undefined): Tag[] {
  if (!title) return [];
  const own = CLUB.get(titleKey(title));
  if (own) return own.flatMap((x) => BY_ID.get(x) ?? []);
  const b = bookByTitle(title);
  return b ? tagsForId(b.id) : [];
}

/**
 * The tags that come up most across a set of books (a club's lineup, read and scheduled).
 * Ties go to the tag seen in the more recent book, so titles are expected newest first.
 */
export function topTags(titles: (string | null | undefined)[], n = 3): Tag[] {
  const seen = new Map<string, { tag: Tag; count: number; first: number }>();
  titles.forEach((t, i) => {
    for (const tag of tagsForTitle(t)) {
      const s = seen.get(tag.id);
      if (s) s.count++;
      else seen.set(tag.id, { tag, count: 1, first: i });
    }
  });
  return [...seen.values()].sort((a, b) => b.count - a.count || a.first - b.first).slice(0, n).map((s) => s.tag);
}

/**
 * The genres (codes from ./genres) that come up most across a set of books, each book counted once per genre
 * its tags fall under. Ties go to the more recent book, so titles are expected newest first.
 */
export function topGenres(titles: (string | null | undefined)[], n = 3): string[] {
  const seen = new Map<string, { count: number; first: number }>();
  titles.forEach((t, i) => {
    for (const g of new Set(tagsForTitle(t).map((tag) => tag.genre))) {
      const s = seen.get(g);
      if (s) s.count++;
      else seen.set(g, { count: 1, first: i });
    }
  });
  return [...seen.entries()].sort(([, a], [, b]) => b.count - a.count || a.first - b.first).slice(0, n).map(([g]) => g);
}
