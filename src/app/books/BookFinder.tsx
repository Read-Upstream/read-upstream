"use client";

import { useMemo, useState } from "react";
import { BookGrid, BookTile } from "@/components/BookTile";
import { Cover } from "@/components/Cover";
import { catalogCover } from "@/lib/covers";
import {
  FILTERS, FilterBar, NONE, PAGE, ShowMore, bookPath, filterCounts, isKids, matches, useCatalog,
  type Book, type CatalogProps, type FilterId, type Picked,
} from "@/components/book/Catalog";
import { GENRE_OPTIONS } from "@/lib/catalog-facts";

/** Books per genre shelf: one row on a computer (BookGrid is six across). */
const SHELF = 6;

const norm = (s: string) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase();

/**
 * /books is where you look for a book (Jordan, 11 Dec): search by title or author, who it's for, and the genre,
 * era, country, length and free-to-read filters. Until you search or filter, the page shows a shelf per genre,
 * its most-listed books first, each with a See all that turns that genre's filter on (Jordan, 12 Dec: every book
 * now has a club guide, so the club-guide section and filter no longer told anything apart). Once you search or
 * filter, the matches, as the same cover tiles, most-listed first (Jordan, 11 Dec).
 */
export function BookFinder(catalog: CatalogProps) {
  const { books, facts } = useCatalog(catalog);
  const [picked, setPicked] = useState<Picked>(NONE);
  const [free, setFree] = useState(false);
  const [who, setWho] = useState<"all" | "adults" | "kids">("all");
  const [q, setQ] = useState("");
  const [shown, setShown] = useState(PAGE);

  // Books for the chosen readers, matching the search: what the filters narrow down.
  const searched = useMemo(() => {
    const k = norm(q.trim());
    return books
      .filter((b) => (who === "all" ? true : who === "kids" ? isKids(b) : !isKids(b)))
      .filter((b) => !k || norm(b.t).includes(k) || norm(b.a).includes(k));
  }, [books, who, q]);
  const base = searched;

  const ranked = useMemo(
    () => base.filter((b) => matches(facts[b.id], picked, free)).sort((x, y) => y.l.length - x.l.length || x.t.localeCompare(y.t)),
    [base, facts, picked, free],
  );
  const counts = useMemo(() => filterCounts(base, facts, picked, free), [base, facts, picked, free]);
  const freeCount = useMemo(() => base.filter((b) => matches(facts[b.id], picked, true)).length, [base, facts, picked]);

  // The default view: every genre's books, most-listed first.
  const shelves = useMemo(() => {
    const by = new Map<string, Book[]>(GENRE_OPTIONS.map((g) => [g.id, []]));
    for (const b of books) by.get(facts[b.id]?.g ?? "")?.push(b);
    return GENRE_OPTIONS.map((g) => {
      const all = by.get(g.id)!.sort((x, y) => y.l.length - x.l.length || x.t.localeCompare(y.t));
      return { ...g, total: all.length, books: all.slice(0, SHELF) };
    }).filter((s) => s.total > 0);
  }, [books, facts]);

  const reset = () => setShown(PAGE);
  const pick = (f: FilterId, id: string) => {
    reset();
    setPicked((p) => {
      const n = new Set(p[f]);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return { ...p, [f]: n };
    });
  };
  const clearFilter = (f: FilterId) => {
    reset();
    setPicked((p) => ({ ...p, [f]: new Set() }));
  };
  const filtering = free || FILTERS.some(({ id }) => picked[id].size > 0);
  const searching = filtering || who !== "all" || q.trim() !== "";
  const clearAll = () => {
    reset();
    setPicked(NONE());
    setFree(false);
  };
  const seeAll = (genre: string) => {
    reset();
    setPicked({ ...NONE(), g: new Set([genre]) });
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="mt-8">
      {/* -mt-3: the bar's own padding (there so it has room when it sticks) sits inside the title gap, so the controls
          start space.title under the page title, as they do on /lists. */}
      <div className="sticky top-0 z-10 -mx-4 -mt-3 bg-page/95 px-4 py-3 backdrop-blur">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="segmented grid grid-cols-3 sm:w-80" role="group" aria-label="Who the books are for">
            {(["all", "adults", "kids"] as const).map((w) => (
              <button key={w} type="button" aria-pressed={who === w} onClick={() => { setWho(w); reset(); }} className="segment px-0 capitalize">
                {w === "all" ? "All books" : w}
              </button>
            ))}
          </div>
          <label className="sr-only" htmlFor="q">Search titles and authors</label>
          <input
            id="q"
            type="search"
            value={q}
            onChange={(e) => { setQ(e.target.value); reset(); }}
            placeholder="Search titles and authors"
            autoComplete="off"
            className="field sm:max-w-xs"
          />
          <p className="text-sm text-fg-muted sm:ml-auto" aria-live="polite">
            {ranked.length.toLocaleString()} {ranked.length === 1 ? "book" : "books"}
          </p>
        </div>
        <FilterBar
          picked={picked}
          counts={counts}
          toggles={[
            { label: "Free to read", title: "Public domain in the US: free ebooks and audiobooks", on: free, set: (v) => { setFree(v); reset(); }, count: freeCount },
          ]}
          pick={pick}
          clearFilter={clearFilter}
          filtering={filtering}
          clearAll={clearAll}
        />
      </div>

      {!searching ? (
        shelves.map((s, i) => (
          <section key={s.id} className={i ? "mt-12" : "mt-10"} aria-labelledby={`shelf-${s.id}`}>
            <div className="flex items-baseline justify-between gap-4">
              <h2 id={`shelf-${s.id}`} className="text-headline">{s.label}</h2>
              {s.total > s.books.length && (
                <button type="button" className="link shrink-0 text-sm" onClick={() => seeAll(s.id)}>
                  See all {s.total.toLocaleString()}
                </button>
              )}
            </div>
            <BookGrid className="mt-5">{s.books.map(tile)}</BookGrid>
          </section>
        ))
      ) : ranked.length === 0 ? (
        <p className="mt-8">
          {filtering ? "No books match all of those filters." : "No book in the catalog matches that."}{" "}
          {filtering && <button type="button" className="link" onClick={clearAll}>Clear filters</button>}
        </p>
      ) : (
        <BookGrid label="Matching books" className="mt-6">{ranked.slice(0, shown).map(tile)}</BookGrid>
      )}
      {searching && <ShowMore shown={shown} total={ranked.length} more={() => setShown((s) => s + PAGE * 2)} />}
    </div>
  );
}

/** One book as a cover tile: author, then how many lists name it (or that a club here added it). */
function tile(b: Book) {
  const n = b.l.filter((id) => id !== "clubs").length;
  return (
    <BookTile
      key={b.id}
      href={bookPath(b)}
      cover={<Cover src={b.slug ? b.cover : catalogCover(b)} title={b.t} author={b.a} className="w-full" />}
      title={b.t}
      lines={[b.a, n ? `${n} ${n === 1 ? "list" : "lists"}` : "Added by a club"]}
    />
  );
}
