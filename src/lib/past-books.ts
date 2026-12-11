import "server-only";
import { aiReadHistory } from "./history-ai";
import { MAX_HISTORY_ROWS, parseHistory } from "./history";
import { bookByTitle, bookHref } from "./books";
import { catalogCover } from "./covers";
import { searchBeyondCatalog } from "./book-search-remote";
import { fold, matchScore, sameBookKey, tidyCase } from "./book-search";

/** One book from a pasted list, matched and ready for the organizer to check before it is saved. */
export type PastBookRow = {
  title: string;
  author: string | null;
  cover: string | null;
  /** The book's page on Read Upstream, when it has one. */
  page: string | null;
  /** False when no library knew the title, so it goes in exactly as typed. */
  found: boolean;
  month: number | null;
  year: number | null;
  /** Already among the club's meetings, so it starts unticked. */
  already: boolean;
};

type Read = { title: string; author: string | null; month: number | null; year: number | null };

/** Claude reads the paste when it can; otherwise the rule-based reader, which handles tidy lists and spreadsheets. */
export async function readPaste(text: string): Promise<{ rows: Read[]; ai: boolean }> {
  const ai = await aiReadHistory(text);
  if (ai) return { rows: ai.slice(0, MAX_HISTORY_ROWS), ai: true };
  const parsed = parseHistory(text);
  return {
    ai: false,
    rows: parsed.rows.map((r) => ({
      title: r.title,
      author: r.author,
      month: r.date && (r.precision === "day" || r.precision === "month") ? Number(r.date.slice(5, 7)) : null,
      year: r.date && r.precision !== "none" ? Number(r.date.slice(0, 4)) : null,
    })),
  };
}

const surname = (a: string | null | undefined) => fold((a ?? "").split(/,| and | with | & /)[0]).split(" ").pop() ?? "";

/** The book a typed title means: our catalog first (it has a book page), then Open Library and Google Books. */
export async function matchBook(title: string, author: string | null): Promise<Omit<PastBookRow, "month" | "year" | "already">> {
  const known = bookByTitle(title);
  if (known && (!author || !surname(author) || surname(author) === surname(known.a))) {
    return { title: known.t, author: known.a || author, cover: catalogCover(known), page: bookHref(known), found: true };
  }
  const hits = await searchBeyondCatalog(author ? `${title} ${author}` : title, 3).catch(() => []);
  const hit = hits.find((h) => matchScore(title, h.title, h.author) > 0 && (!author || surname(h.author) === surname(author)));
  if (hit) {
    const t = tidyCase(hit.title);
    const inCatalog = bookByTitle(t);
    const same = inCatalog && sameBookKey(inCatalog.t, inCatalog.a) === sameBookKey(t, hit.author);
    return {
      title: same ? inCatalog.t : t,
      author: hit.author || author,
      cover: same ? catalogCover(inCatalog) : (hit.cover ?? null),
      page: same ? bookHref(inCatalog) : null,
      found: true,
    };
  }
  return { title, author, cover: null, page: null, found: false };
}
