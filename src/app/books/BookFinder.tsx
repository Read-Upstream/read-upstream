"use client";

import { useMemo, useState } from "react";
import {
  BookRow, FILTERS, FilterBar, NONE, PAGE, ShowMore, bookPath, filterCounts, isKids, listName, matches, useCatalog,
  type CatalogProps, type FilterId, type Picked,
} from "@/components/book/Catalog";

const norm = (s: string) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase();

/**
 * /books is where you look for a book (Jordan, 11 Dec): search by title or author, who it's for, and the genre,
 * era, country, length, free-to-read and club-guide filters. Ranked by how many best-book lists name it.
 */
export function BookFinder({ guided, ...catalog }: CatalogProps & { guided: string[] }) {
  const { books, facts } = useCatalog(catalog);
  const hasGuide = useMemo(() => new Set(guided.map((s) => `/books/${s}`)), [guided]);
  const [picked, setPicked] = useState<Picked>(NONE);
  const [free, setFree] = useState(false);
  const [guide, setGuide] = useState(false);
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
  const base = useMemo(() => (guide ? searched.filter((b) => hasGuide.has(bookPath(b))) : searched), [searched, guide, hasGuide]);

  const ranked = useMemo(
    () => base.filter((b) => matches(facts[b.id], picked, free)).sort((x, y) => y.l.length - x.l.length || x.t.localeCompare(y.t)),
    [base, facts, picked, free],
  );
  const counts = useMemo(() => filterCounts(base, facts, picked, free), [base, facts, picked, free]);
  const freeCount = useMemo(() => base.filter((b) => matches(facts[b.id], picked, true)).length, [base, facts, picked]);
  const guideCount = useMemo(
    () => searched.filter((b) => hasGuide.has(bookPath(b)) && matches(facts[b.id], picked, free)).length,
    [searched, hasGuide, facts, picked, free],
  );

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
  const filtering = free || guide || FILTERS.some(({ id }) => picked[id].size > 0);
  const clearAll = () => {
    reset();
    setPicked(NONE());
    setFree(false);
    setGuide(false);
  };

  return (
    <div className="mt-8">
      <div className="sticky top-0 z-10 -mx-4 border-y border-line bg-page/95 px-4 py-3 backdrop-blur">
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
            { label: "Club guide", title: "Summary, kids notes and discussion questions", on: guide, set: (v) => { setGuide(v); reset(); }, count: guideCount },
          ]}
          pick={pick}
          clearFilter={clearFilter}
          filtering={filtering}
          clearAll={clearAll}
        />
      </div>

      {ranked.length === 0 ? (
        <p className="mt-8">
          {filtering ? "No books match all of those filters." : "No book in the catalog matches that."}{" "}
          {filtering && <button type="button" className="link" onClick={clearAll}>Clear filters</button>}
        </p>
      ) : (
        <ol className="mt-4 divide-y divide-line">
          {ranked.slice(0, shown).map((b, i) => {
            const lists = b.l.filter((id) => id !== "clubs");
            return (
              <BookRow
                key={b.id}
                b={b}
                rank={i + 1}
                lists={
                  lists.length ? (
                    <><strong>On {lists.length} {lists.length === 1 ? "list" : "lists"}:</strong>{" "}<span className="text-fg-muted">{lists.map(listName).join(" · ")}</span></>
                  ) : null
                }
                extra={hasGuide.has(bookPath(b)) ? <p className="mt-1 text-sm font-semibold">Club guide: summary, kids notes and discussion questions</p> : null}
              />
            );
          })}
        </ol>
      )}
      <ShowMore shown={shown} total={ranked.length} more={() => setShown((s) => s + PAGE * 2)} />
    </div>
  );
}
