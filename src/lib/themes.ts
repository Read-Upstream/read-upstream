/**
 * P19: theme and genre shelves. Themes come from club guides; genres from Wikidata (CC0). A shelf gets a page
 * once three or more books share it. Too-broad labels ("novel", "fiction") are skipped.
 */
import { BOOKS, type Book, slugify } from "@/lib/books";
import { allGuides } from "@/data/book-guides";
import { enrichmentFor } from "@/lib/book-enrichment";

const SKIP = new Set([
  "novel", "fiction", "literary fiction", "literature", "prose", "book", "fiction literature", "literary work",
  "narrative", "story", "written work", "speculative fiction", "genre fiction", "popular fiction", "modernist literature",
]);
export const MIN_BOOKS = 3;

export type Shelf = { slug: string; name: string; kind: "theme" | "genre"; books: Book[] };

let SHELVES: Map<string, Shelf> | null = null;

function shelves() {
  if (SHELVES) return SHELVES;
  const m = new Map<string, Shelf>();
  const add = (name: string, kind: Shelf["kind"], b: Book) => {
    const clean = name.trim();
    if (!clean || SKIP.has(clean.toLowerCase())) return;
    const slug = slugify(clean);
    if (!slug) return;
    const s = m.get(slug) ?? { slug, name: clean[0].toUpperCase() + clean.slice(1), kind, books: [] };
    if (kind === "theme") s.kind = "theme";
    if (!s.books.some((x) => x.id === b.id)) s.books.push(b);
    m.set(slug, s);
  };
  for (const g of allGuides()) {
    const b = BOOKS.find((x) => x.slug === g.slug);
    if (b) for (const t of g.themes) add(t, "theme", b);
  }
  for (const b of BOOKS) for (const g of enrichmentFor(b.id)?.genres ?? []) add(g, "genre", b);
  for (const s of m.values()) s.books.sort((a, b) => b.l.length - a.l.length);
  SHELVES = m;
  return m;
}

/** Shelves with a page (three or more books), biggest first. */
export function allShelves() {
  return [...shelves().values()].filter((s) => s.books.length >= MIN_BOOKS).sort((a, b) => b.books.length - a.books.length || a.name.localeCompare(b.name));
}
export function shelfBySlug(slug: string) {
  const s = shelves().get(slug);
  return s && s.books.length >= MIN_BOOKS ? s : null;
}
/** Every theme or genre this book carries, with whether it has a shelf page. */
export function shelvesFor(b: Book) {
  return [...shelves().values()].filter((s) => s.books.some((x) => x.id === b.id)).map((s) => ({ ...s, hasPage: s.books.length >= MIN_BOOKS }));
}
