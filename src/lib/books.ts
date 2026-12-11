/**
 * Book identity and list-derived facts for book pages (/books/[slug]).
 * Everything here is computed from src/data/books.json, so every book on any list gets a page.
 */
import data from "@/data/books.json";
import { catalogCover, coverFromId, coverFromIsbn, foundCover } from "@/lib/covers";

export type BookList = { id: string; name: string; by: string; url: string | null; audience: string; note?: string };
export type BookRow = {
  id: number; t: string; a: string; y: number | null; l: string[];
  amz?: string; aud?: string; isbn?: string; c?: number; k?: boolean; topic?: string; hrs?: number;
};
export type Book = BookRow & { slug: string };

export const LISTS = data.lists as BookList[];
const ROWS = data.books as BookRow[];
export const LIST_BY_ID = new Map(LISTS.map((l) => [l.id, l]));

/** Short names for lists, used in chips and tables. */
export const LIST_SHORT: Record<string, string> = {
  "21cpf": "Foundation",
  bestsellers: "Wikipedia bestsellers",
  "britannica-12": "Britannica 12",
  "oedb-50": "OEDb 50",
  bokklubben: "Bokklubben",
  "tjed-children": "TJEd family",
  "tjed-youth": "TJEd youth",
  "tjed-adults": "TJEd adults",
  "aom-100": "Art of Manliness 100",
  peterson: "Peterson",
  "bbc-11": "BBC 11",
  "booktrust-100": "BookTrust 100",
  "nypl-110": "NYPL 110",
  "rd-25": "Reader’s Digest 25",
  "time-100": "TIME 100 kids",
  "reedsy-125": "Reedsy 125",
  "csm-50": "Common Sense 50",
  "ml-novels": "Modern Library novels",
  "ml-nonfiction": "Modern Library nonfiction",
  "time-novels": "TIME novels",
  "nyt-21st": "NYT 21st century",
  "great-american-read": "Great American Read",
  "bbc-big-read": "BBC Big Read",
  newbery: "Newbery Medal",
  caldecott: "Caldecott Medal",
  "time-ya": "TIME YA",
};

/** The kinds of judges behind the lists. A book praised by several camps is a safer club pick. */
export const CAMPS: { id: string; name: string; blurb: string; lists: string[] }[] = [
  { id: "critics", name: "Critics and editors", blurb: "Panels of critics, editors and authors", lists: ["britannica-12", "oedb-50", "bokklubben", "ml-novels", "ml-nonfiction", "time-novels", "nyt-21st"] },
  { id: "readers", name: "Readers", blurb: "Public votes and all-time sales", lists: ["bestsellers", "great-american-read", "bbc-big-read"] },
  { id: "formation", name: "Great Books and character", blurb: "Reading lists for a formed mind and life", lists: ["21cpf", "tjed-adults", "tjed-youth", "tjed-children", "aom-100", "peterson"] },
  { id: "kids", name: "Kids’ lists", blurb: "Librarians, teachers and editors choosing for kids", lists: ["bbc-11", "booktrust-100", "nypl-110", "rd-25", "time-100", "reedsy-125", "csm-50", "time-ya"] },
  { id: "medals", name: "Medals", blurb: "The American Library Association’s annual prizes", lists: ["newbery", "caldecott"] },
];

export function slugify(s: string) {
  return s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’']/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
}

function lastName(a: string) {
  const first = a.split(/,| and | with /)[0].trim();
  return first.split(/\s+/).pop() ?? first;
}

/** Stable slugs: the title, plus the author's surname when two books share a title. */
export const BOOKS: Book[] = (() => {
  const counts = new Map<string, number>();
  for (const b of ROWS) counts.set(slugify(b.t), (counts.get(slugify(b.t)) ?? 0) + 1);
  const used = new Set<string>();
  return ROWS.map((b) => {
    let slug = slugify(b.t) || `book-${b.id}`;
    if ((counts.get(slug) ?? 0) > 1) slug = `${slug}-${slugify(lastName(b.a))}`;
    while (used.has(slug)) slug = `${slug}-${b.id}`;
    used.add(slug);
    return { ...b, slug };
  });
})();

const BY_SLUG = new Map(BOOKS.map((b) => [b.slug, b]));
const BY_ID = new Map(BOOKS.map((b) => [b.id, b]));

export function bookBySlug(slug: string) {
  return BY_SLUG.get(slug) ?? null;
}
export function bookById(id: number) {
  return BY_ID.get(id) ?? null;
}

/** Normalised title for matching club meeting records (free text) to list books. */
export function titleKey(t: string) {
  return slugify(t.replace(/^(the|a|an)\s+/i, "").replace(/[:(].*$/, ""));
}
const BY_TITLE = new Map<string, Book>();
for (const b of BOOKS) if (!BY_TITLE.has(titleKey(b.t))) BY_TITLE.set(titleKey(b.t), b);
export function bookByTitle(t: string | null | undefined) {
  return t ? BY_TITLE.get(titleKey(t)) ?? null : null;
}

export function bookHref(b: Pick<Book, "slug">) {
  return `/books/${b.slug}`;
}

/** The catalog's cover, else one the `book-covers` run found (Open Library, Google Books, ... a theme picture), else by ISBN. */
export function coverFor(b: Pick<BookRow, "id" | "c" | "isbn">, size: "S" | "M" | "L" = "M") {
  return catalogCover(b, size);
}

/**
 * The one cover for a book wherever it shows: a club meeting, a proposal, a list or its page. If the title is in the
 * catalog, its catalog cover wins over a cover stored with the meeting, so the same book never shows two different
 * covers (or a cover in one place and none in another). Then the stored cover, then the catalog's ISBN cover.
 */
export function bookCover(title: string | null | undefined, stored?: string | null) {
  const b = bookByTitle(title);
  const found = b ? foundCover(b.id) : null;
  return found?.u ?? (b && coverFromId(b.c)) ?? stored ?? (b ? coverFromIsbn(b.isbn) : null) ?? null;
}

export function yearLabel(y: number | null | undefined) {
  if (y === null || y === undefined) return "";
  return y < 0 ? `${-y} BC` : String(y);
}

const KIDS_LISTS = new Set(LISTS.filter((l) => l.audience === "kids").map((l) => l.id));
// A book on no list at all (the Foundation's newer adult nonfiction) is not a kids book: `every` is true of an empty list.
export const isKidsBook = (b: BookRow) => (b.k !== undefined ? b.k : b.l.length > 0 && b.l.every((id) => KIDS_LISTS.has(id)));
/** Read with kids: a kids book, or on at least one kids' list (Anne of Green Gables, Treasure Island). */
export const readWithKids = (b: BookRow) => isKidsBook(b) || b.l.some((id) => KIDS_LISTS.has(id));

/** US public domain: published 1930 or earlier (as of 2026; 1931 books join on 1 January 2027). */
export function publicDomainYear(now = new Date()) {
  return now.getUTCFullYear() - 96;
}
export const isPublicDomain = (b: BookRow) => b.y !== null && b.y !== undefined && b.y <= publicDomainYear();

/** How many books sit on each number of lists, for the consensus chart. */
export const LIST_COUNT_HISTOGRAM: number[] = (() => {
  const max = Math.max(...BOOKS.map((b) => b.l.length));
  const h = new Array(max + 1).fill(0);
  for (const b of BOOKS) h[b.l.length]++;
  return h;
})();

/** Share of books on fewer lists than this one (0 to 1). */
export function consensusPercentile(b: BookRow) {
  const fewer = LIST_COUNT_HISTOGRAM.slice(0, b.l.length).reduce((s, n) => s + n, 0);
  return fewer / BOOKS.length;
}

export function campsFor(b: BookRow) {
  return CAMPS.map((c) => ({ ...c, on: c.lists.filter((id) => b.l.includes(id)) }));
}

/** List weight: a book sharing a short, selective list says more than sharing a long one. */
const LIST_DF = new Map<string, number>();
for (const b of BOOKS) for (const id of b.l) LIST_DF.set(id, (LIST_DF.get(id) ?? 0) + 1);
const idf = (id: string) => Math.log(BOOKS.length / (LIST_DF.get(id) ?? 1));

/** Books most often listed alongside this one (cosine similarity over idf-weighted list membership). */
export function similarBooks(b: Book, n = 6) {
  const norm = (x: BookRow) => Math.sqrt(x.l.reduce((s, id) => s + idf(id) ** 2, 0));
  const nb = norm(b);
  const mine = new Set(b.l);
  const scored: { book: Book; score: number; shared: string[] }[] = [];
  for (const o of BOOKS) {
    if (o.id === b.id) continue;
    const shared = o.l.filter((id) => mine.has(id));
    if (shared.length < Math.min(2, b.l.length)) continue;
    const dot = shared.reduce((s, id) => s + idf(id) ** 2, 0);
    scored.push({ book: o, score: dot / (nb * norm(o)) + o.l.length * 0.002, shared });
  }
  scored.sort((x, y) => y.score - x.score);
  return scored.slice(0, n);
}

/** Author key that ignores spacing and punctuation ("C.S. Lewis" = "C. S. Lewis"). First-named author only. */
export function authorKey(a: string) {
  return a.split(/,| and | with | & /)[0].toLowerCase().replace(/[^a-z]/g, "");
}
const BY_AUTHOR = new Map<string, Book[]>();
for (const b of BOOKS) {
  const k = authorKey(b.a);
  if (!k) continue;
  BY_AUTHOR.set(k, [...(BY_AUTHOR.get(k) ?? []), b]);
}
/** Other books by the same author on the lists, most-listed first. */
export function otherBooksByAuthor(b: Book, n = 6) {
  return (BY_AUTHOR.get(authorKey(b.a)) ?? [])
    .filter((o) => o.id !== b.id && titleKey(o.t) !== titleKey(b.t))
    .sort((x, y) => y.l.length - x.l.length || (x.y ?? 0) - (y.y ?? 0))
    .slice(0, n);
}
