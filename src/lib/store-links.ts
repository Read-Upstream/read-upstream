import data from "@/data/store-links.json";
import { bookByTitle, type Book } from "./books";

/**
 * Links to a book's own page on the four sites readers review on. IDs come from open data
 * (scripts/find_store_links.py -> src/data/store-links.json, keyed by book slug; hand fixes in
 * data/store-links/overrides.json). Best first: the site's own ID, then an ISBN address the site
 * redirects to the book's page, and only then a search.
 */

export type StoreIds = Partial<Record<"isbn13" | "isbn10" | "asin" | "goodreads" | "storygraph" | "librarything" | "checked", string>>;
export type StoreSite = "Goodreads" | "Amazon" | "StoryGraph" | "LibraryThing";
/** `page`: the book's own page. `isbn`: an ISBN address that lands on it. `search`: search results. */
export type StoreLink = { name: StoreSite; href: string; kind: "page" | "isbn" | "search" };

const BOOKS = (data as { books: Record<string, StoreIds> }).books;

export function storeIdsFor(slug: string): StoreIds {
  return BOOKS[slug] ?? {};
}

function isbn10From13(isbn13: string) {
  if (!/^978\d{10}$/.test(isbn13)) return null;
  const core = isbn13.slice(3, 12);
  const s = [...core].reduce((t, d, i) => t + (10 - i) * Number(d), 0);
  const check = (11 - (s % 11)) % 11;
  return core + (check === 10 ? "X" : String(check));
}

/** The four links for a book in the catalog, or by title and author for one that isn't. */
export function storeLinks(book: Pick<Book, "slug"> | null, title: string, author: string | null): StoreLink[] {
  const ids = book ? storeIdsFor(book.slug) : {};
  const q = encodeURIComponent([title, author].filter(Boolean).join(" "));
  const isbn = ids.isbn13 ?? ids.isbn10 ?? null;
  const asin = ids.asin ?? ids.isbn10 ?? (ids.isbn13 ? isbn10From13(ids.isbn13) : null);
  return [
    ids.goodreads
      ? { name: "Goodreads", href: `https://www.goodreads.com/book/show/${ids.goodreads}`, kind: "page" }
      : isbn
        ? { name: "Goodreads", href: `https://www.goodreads.com/book/isbn/${isbn}`, kind: "isbn" }
        : { name: "Goodreads", href: `https://www.goodreads.com/search?q=${q}`, kind: "search" },
    asin
      ? { name: "Amazon", href: `https://www.amazon.com/dp/${asin}`, kind: "page" }
      : { name: "Amazon", href: `https://www.amazon.com/s?k=${q}&i=stripbooks`, kind: "search" },
    ids.storygraph
      ? { name: "StoryGraph", href: `https://app.thestorygraph.com/books/${ids.storygraph}`, kind: "page" }
      : // StoryGraph has no ISBN address; searching by ISBN finds the one edition.
        { name: "StoryGraph", href: `https://app.thestorygraph.com/browse?search_term=${isbn ?? q}`, kind: "search" },
    ids.librarything
      ? { name: "LibraryThing", href: `https://www.librarything.com/work/${ids.librarything}`, kind: "page" }
      : isbn
        ? { name: "LibraryThing", href: `https://www.librarything.com/isbn/${isbn}`, kind: "isbn" }
        : { name: "LibraryThing", href: `https://www.librarything.com/search.php?search=${q}`, kind: "search" },
  ];
}

/** Same, matching a meeting's free-text title to the catalog. */
export function storeLinksForTitle(title: string, author: string | null): StoreLink[] {
  return storeLinks(bookByTitle(title), title, author);
}

/** The Amazon page, for the book page's one plain buy link. Null when we'd only have a search. */
export function amazonPage(book: Pick<Book, "slug">): string | null {
  const a = storeLinks(book, "", null).find((l) => l.name === "Amazon");
  return a && a.kind === "page" ? a.href : null;
}
