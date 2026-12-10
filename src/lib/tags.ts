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
import type { GenreCode } from "@/lib/genres";

export const TAGS = [
  // Fiction
  { id: "classic", label: "Classic novels", genre: "L" },
  { id: "modern", label: "Modern literary fiction", genre: "L" },
  { id: "short-stories", label: "Short stories", genre: "L" },
  { id: "satire", label: "Satire and humor", genre: "L" },
  { id: "adventure", label: "Adventure stories", genre: "L" },
  { id: "dystopian", label: "Dystopian", genre: "S" },
  { id: "science-fiction", label: "Science fiction", genre: "S" },
  { id: "fantasy", label: "Fantasy", genre: "S" },
  { id: "crime", label: "Crime and detective fiction", genre: "M" },
  { id: "thrillers", label: "Thrillers and spy fiction", genre: "M" },
  { id: "historical-fiction", label: "Historical fiction", genre: "H" },
  { id: "war-fiction", label: "War fiction", genre: "H" },
  // Kids and teens
  { id: "picture-books", label: "Picture books", genre: "K" },
  { id: "early-readers", label: "Early readers and chapter books", genre: "K" },
  { id: "fairy-tales", label: "Fairy tales and folklore", genre: "K" },
  { id: "animal-stories", label: "Animal stories", genre: "K" },
  { id: "middle-grade", label: "Middle grade", genre: "Y" },
  { id: "young-adult", label: "Young adult", genre: "Y" },
  // Poetry, drama and myth
  { id: "poetry", label: "Poetry", genre: "V" },
  { id: "plays", label: "Plays", genre: "V" },
  { id: "myths", label: "Myths and epics", genre: "V" },
  // History and current affairs
  { id: "ancient-history", label: "Ancient and classical history", genre: "T" },
  { id: "western-civ", label: "Western civilization", genre: "T" },
  { id: "american-history", label: "American history", genre: "T" },
  { id: "military-history", label: "Military history", genre: "T" },
  { id: "spies", label: "Spies and intelligence", genre: "T" },
  { id: "true-crime", label: "True crime", genre: "T" },
  { id: "exploration", label: "Exploration and survival", genre: "T" },
  { id: "politics", label: "Politics and current affairs", genre: "T" },
  { id: "economics", label: "Economics and business", genre: "T" },
  { id: "culture-society", label: "Culture and society", genre: "T" },
  // Lives
  { id: "biography", label: "Biography", genre: "B" },
  { id: "memoir", label: "Memoir", genre: "B" },
  // Science
  { id: "science", label: "Science", genre: "C" },
  { id: "technology", label: "Technology", genre: "C" },
  { id: "nature", label: "Nature and animals", genre: "C" },
  { id: "health", label: "Health and the body", genre: "C" },
  // Ideas and faith
  { id: "philosophy", label: "Philosophy", genre: "I" },
  { id: "religion", label: "Religion and faith", genre: "I" },
  { id: "psychology", label: "Psychology", genre: "I" },
  { id: "social-science", label: "Social science", genre: "I" },
  // Practical and family
  { id: "parenting", label: "Parenting", genre: "P" },
  { id: "education", label: "Education", genre: "P" },
  { id: "character", label: "Character and self-improvement", genre: "P" },
] as const satisfies readonly { id: string; label: string; genre: GenreCode }[];

export type TagId = (typeof TAGS)[number]["id"];
export type Tag = (typeof TAGS)[number];

const BY_ID = new Map<string, Tag>(TAGS.map((t) => [t.id, t]));
export const tagById = (id: string) => BY_ID.get(id) ?? null;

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
