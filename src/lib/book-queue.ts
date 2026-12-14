import "server-only";
/**
 * The book page queue (ops/BOOK_PAGE_CHECKLIST.md): every book clubs here proposed, scheduled or read, then the rest
 * of the catalog, each with the parts of its page still missing. Jordan, 10 Dec: "For every book that is proposed or
 * added to ReadUpstream.org, we need a queue of pages needing to be developed."
 *
 * Read by /api/book-queue, which the book-queue GitHub Action turns into the "Book pages to prepare" issue.
 * Titles and counts only: no club names, no people.
 */
import { BOOKS, coverFor, type Book } from "@/lib/books";
import { clubCatalog } from "@/lib/club-books";
import { guideFor } from "@/data/book-guides";
import { summaryFor } from "@/lib/book-summaries";
import { enrichmentFor } from "@/lib/book-enrichment";
import { amazonPage } from "@/lib/store-links";

/** The checklist steps the queue can see from the site's data. The rest are checked by hand while preparing. */
export const STEPS = {
  summary: "What the book is about",
  guide: "Club guide",
  cover: "Cover",
  facts: "Year, author and page count",
  store: "Direct store link (the book's own page, not a search)",
  source: "A source for the facts",
} as const;
export type Step = keyof typeof STEPS;

export type QueueItem = {
  slug: string;
  title: string;
  author: string;
  url: string;
  /** clubs: a club here proposed, scheduled or read it. catalog: on a best-book list. */
  why: "clubs" | "catalog";
  /** Best-book lists it is on (0 for a book only clubs added). */
  lists: number;
  /** Clubs that added it, for a book that is on no list. */
  clubs: number | null;
  /** When a club first added it (YYYY-MM-DD), for a book that is on no list, so a page left waiting stands out. */
  added: string | null;
  missing: Step[];
};

/** A link straight to one edition's page, not a search. */
export const isDirectStoreLink = (u: string | null | undefined) => !!u && /amazon\.[a-z.]+\/(dp|gp\/product)\/[A-Z0-9]{10}|bookshop\.org\/(p\/books|a\/\d+\/\d{10,13})|barnesandnoble\.com\/w\//i.test(u);

function catalogMissing(b: Book): Step[] {
  const m: Step[] = [];
  const g = guideFor(b.slug);
  if (!g && !summaryFor(b.slug)) m.push("summary");
  if (!g) m.push("guide");
  if (!coverFor(b)) m.push("cover");
  if (!b.y || !b.a) m.push("facts");
  if (!amazonPage(b) && !isDirectStoreLink(b.amz)) m.push("store");
  if (!g?.sources?.length && !enrichmentFor(b.id)) m.push("source");
  return m;
}

export async function bookQueue(): Promise<{ generated: string; steps: typeof STEPS; clubs: QueueItem[]; catalog: QueueItem[]; done: number }> {
  const { listed, added } = await clubCatalog();
  const site = "https://readupstream.org/books/";
  const clubs: QueueItem[] = [];
  let done = 0;
  for (const c of added) {
    const g = guideFor(c.slug);
    const missing: Step[] = [];
    if (!g && !summaryFor(c.slug)) missing.push("summary");
    if (!g) missing.push("guide");
    if (!c.cover) missing.push("cover");
    if (!c.y || !c.a || !c.pages) missing.push("facts");
    if (!amazonPage(c)) missing.push("store");
    if (!c.olWork && !g?.sources?.length) missing.push("source");
    clubs.push({ slug: c.slug, title: c.t, author: c.a, url: site + c.slug, why: "clubs", lists: 0, clubs: c.clubs, added: c.added, missing });
  }
  const catalog: QueueItem[] = [];
  for (const b of BOOKS) {
    const missing = catalogMissing(b);
    const item: QueueItem = { slug: b.slug, title: b.t, author: b.a, url: site + b.slug, why: listed.has(b.id) ? "clubs" : "catalog", lists: b.l.length, clubs: null, added: null, missing };
    if (!missing.length) done++;
    else (item.why === "clubs" ? clubs : catalog).push(item);
  }
  // Club books first, the most-added first; then the catalog, most-listed first, newest additions breaking ties.
  clubs.sort((a, b) => (b.clubs ?? 0) - (a.clubs ?? 0) || b.lists - a.lists || a.title.localeCompare(b.title));
  const ids = new Map(BOOKS.map((b) => [b.slug, b.id]));
  catalog.sort((a, b) => b.lists - a.lists || (ids.get(b.slug) ?? 0) - (ids.get(a.slug) ?? 0));
  return { generated: new Date().toISOString(), steps: STEPS, clubs: clubs.filter((x) => x.missing.length), catalog, done };
}
