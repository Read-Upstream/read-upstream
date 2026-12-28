"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import data from "@/data/books.json";
import { Cover } from "@/components/Cover";
import { catalogCover } from "@/lib/covers";
import { BOOKS as BOOK_PAGES, LIST_SHORT } from "@/lib/books";
import { GenreIcon } from "@/components/GenreIcons";
import { ERAS, GENRE_OPTIONS, KINDS, LENGTHS, REGIONS, type Facts, type Option } from "@/lib/catalog-facts";

/**
 * The book catalog in the browser, shared by /books (search and filters) and /lists (choose the lists you trust).
 * Every book on a best-book list, plus the books clubs here added that no list names yet.
 */

const SLUG = new Map(BOOK_PAGES.map((b) => [b.id, b.slug]));

export type List = { id: string; name: string; by: string; url: string | null; audience: string; note?: string };
export type Book = {
  id: number; t: string; a: string; y: number | null; l: string[];
  amz?: string; aud?: string; isbn?: string; c?: number; k?: boolean; topic?: string; hrs?: number;
  /** Club books only: where the page and cover live. */
  slug?: string; cover?: string | null; clubs?: number;
};

/** A book a club added that isn't on any best-book list (src/lib/club-books.ts). */
export type ClubRow = { id: number; slug: string; t: string; a: string; y: number | null; cover: string | null; clubs: number; facts: Facts };

/** What a catalog page is handed by its server component. */
export type CatalogProps = { facts: Record<number, Facts>; clubListed: number[]; clubBooks: ClubRow[] };

const CLUB_LIST: List = {
  id: "clubs",
  name: "Read Upstream clubs",
  by: "Every book a club here has read, scheduled or proposed",
  url: null,
  audience: "all",
  note: "This list grows on its own: when a club records a meeting, pastes in its reading history or a member proposes a book, the book joins.",
};
export const LISTS = [CLUB_LIST, ...(data.lists as List[])];
const STATIC_BOOKS = data.books as Book[];
export const LIST_BY_ID = new Map(LISTS.map((l) => [l.id, l]));
const SHORT: Record<string, string> = { ...LIST_SHORT, clubs: "Read Upstream clubs" };
export const listName = (id: string) => SHORT[id] ?? LIST_BY_ID.get(id)?.name ?? id;
const KIDS_LISTS = new Set(LISTS.filter((l) => l.audience === "kids").map((l) => l.id));
export const isKids = (b: Book) => (b.k !== undefined ? b.k : b.l.every((id) => KIDS_LISTS.has(id)));
export const bookPath = (b: Book) => `/books/${b.slug ?? SLUG.get(b.id)}`;

/** The list books with "clubs" added where a club reads them, plus the club-only books, and every book's facts. */
export function useCatalog({ facts, clubListed, clubBooks }: CatalogProps) {
  return useMemo(() => {
    const listed = new Set(clubListed);
    const books: Book[] = STATIC_BOOKS.map((b) => (listed.has(b.id) ? { ...b, l: [...b.l, "clubs"] } : b));
    const all: Record<number, Facts> = { ...facts };
    for (const c of clubBooks) {
      books.push({ id: c.id, t: c.t, a: c.a, y: c.y, l: ["clubs"], slug: c.slug, cover: c.cover, clubs: c.clubs, k: c.facts.g === "K" || c.facts.g === "Y" });
      all[c.id] = c.facts;
    }
    return { books, facts: all };
  }, [facts, clubListed, clubBooks]);
}

export type FilterId = "g" | "e" | "r" | "n" | "k";
export const FILTERS: { id: FilterId; title: string; options: Option[]; note?: string }[] = [
  { id: "g", title: "Genre", options: GENRE_OPTIONS },
  { id: "k", title: "Fiction or not", options: KINDS },
  { id: "e", title: "Era", options: ERAS, note: "When the book was first published." },
  { id: "r", title: "From", options: REGIONS, note: "Country of origin from Wikidata, or the author's country. Books we can't place yet are left out while this is on." },
  { id: "n", title: "Length", options: LENGTHS, note: "Page counts from Open Library (a typical edition)." },
];
export type Picked = Record<FilterId, Set<string>>;
export const NONE = (): Picked => ({ g: new Set(), e: new Set(), r: new Set(), n: new Set(), k: new Set() });

export function matches(f: Facts | undefined, picked: Picked, free: boolean, skip?: FilterId) {
  if (free && !f?.f) return false;
  for (const { id } of FILTERS) {
    if (id === skip) continue;
    const want = picked[id];
    if (!want.size) continue;
    const v = f?.[id];
    if (!v) return false;
    if (Array.isArray(v) ? !v.some((x) => want.has(x)) : !want.has(v)) return false;
  }
  return true;
}

/** For each filter, how many books each option would show, given every other filter. */
export function filterCounts(base: Book[], facts: Record<number, Facts>, picked: Picked, free: boolean) {
  const out = {} as Record<FilterId, Map<string, number>>;
  for (const { id } of FILTERS) {
    const m = new Map<string, number>();
    for (const b of base) {
      const f = facts[b.id];
      if (!matches(f, picked, free, id)) continue;
      const v = f?.[id];
      for (const x of Array.isArray(v) ? v : v ? [v] : []) m.set(x, (m.get(x) ?? 0) + 1);
    }
    out[id] = m;
  }
  return out;
}

export const PAGE = 50;

function year(y: number | null) {
  if (y === null || y === undefined) return "";
  return y < 0 ? `${-y} BC` : String(y);
}

/** One numbered book in a ranked list: cover, title, author, then `lists` (which lists name it) and any `extra`. */
export function BookRow({ b, rank, lists, extra }: { b: Book; rank: number; lists: ReactNode; extra?: ReactNode }) {
  return (
    <li className="flex gap-4 py-4">
      <span className="w-7 shrink-0 pt-1 text-right text-sm font-semibold text-fg-muted">{rank}</span>
      <Cover src={b.slug ? b.cover : catalogCover(b)} title={b.t} author={b.a} className="w-14 self-start sm:w-16" />
      <div className="min-w-0 flex-1">
        <h3 className="text-subheading leading-snug"><Link href={bookPath(b)} className="hover:underline">{b.t}</Link></h3>
        <p className="text-fg-muted">
          {b.a}
          {b.y ? `, ${year(b.y)}` : ""}
          {b.hrs ? ` · ${b.hrs} hours on Audible` : ""}
        </p>
        <p className="mt-1 text-sm">{lists}</p>
        {b.slug && (
          <p className="mt-1 text-sm text-fg-muted">
            New to the catalog: added by {b.clubs === 1 ? "a club" : `${b.clubs} clubs`} here, not yet on a best-book list.
          </p>
        )}
        {extra}
        {(b.aud || b.amz) && (
          <p className="mt-1 flex gap-4 text-sm font-semibold">
            {b.aud && <a href={b.aud} className="underline" rel="noopener">Audible</a>}
            {b.amz && <a href={b.amz} className="underline" rel="noopener">Amazon</a>}
          </p>
        )}
      </div>
    </li>
  );
}

export function ShowMore({ shown, total, more }: { shown: number; total: number; more: () => void }) {
  if (shown >= total) return null;
  return (
    <button type="button" onClick={more} className="btn-secondary mt-4 w-full">
      Show more ({(total - shown).toLocaleString()} left)
    </button>
  );
}

/** Closes a dropdown when you click outside it or press Escape. */
export function useDismiss(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close]);
  return ref;
}

/** An on/off chip after the dropdowns, such as "Free to read". */
export type Toggle = { label: string; title: string; on: boolean; set: (v: boolean) => void; count: number };

type FilterBarProps = {
  picked: Picked;
  counts: Record<FilterId, Map<string, number>>;
  toggles: Toggle[];
  pick: (f: FilterId, id: string) => void;
  clearFilter: (f: FilterId) => void;
  filtering: boolean;
  clearAll: () => void;
};

export function FilterBar({ picked, counts, toggles, pick, clearFilter, filtering, clearAll }: FilterBarProps) {
  const [open, setOpen] = useState<FilterId | null>(null);
  const ref = useDismiss(open !== null, () => setOpen(null));

  return (
    <div ref={ref} className="relative mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="Filter books">
      {FILTERS.map((f) => {
        const sel = picked[f.id];
        const isOpen = open === f.id;
        const panelId = `filter-${f.id}`;
        const summary =
          sel.size === 0 ? "any" : sel.size === 1 ? f.options.find((o) => sel.has(o.id))?.label.replace(/ \(.*\)$/, "") : `${sel.size} chosen`;
        return (
          <div key={f.id} className="sm:relative">
            <button
              type="button"
              aria-expanded={isOpen}
              aria-controls={panelId}
              onClick={() => setOpen(isOpen ? null : f.id)}
              className={`chip px-3 text-sm font-normal ${sel.size > 0 ? "border-fg" : "text-fg-muted"}`}
            >
              <span className="font-semibold">{f.title}</span>
              <span className={isOpen || sel.size ? undefined : "text-fg-muted"}>{summary}</span>
              <svg aria-hidden="true" viewBox="0 0 12 12" className={`h-3 w-3 shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`}>
                <path d="M2 4.5 6 8.5 10 4.5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            {isOpen && (
              <div
                id={panelId}
                className="absolute left-0 right-0 z-30 mt-2 max-h-[60vh] overflow-y-auto rounded-lg border-[1.5px] border-fg bg-surface shadow-lg sm:right-auto sm:w-80"
              >
                <div /* section-edge */ className="sticky top-0 flex items-center justify-between gap-3 border-b border-line bg-surface px-4 py-2">
                  <span className="text-sm font-semibold">{f.title}</span>
                  {sel.size > 0 && (
                    <button type="button" className="link min-h-9 text-sm" onClick={() => clearFilter(f.id)}>Any</button>
                  )}
                </div>
                <ul className="py-1">
                  {f.options.map((o) => {
                    const n = counts[f.id].get(o.id) ?? 0;
                    return (
                      <li key={o.id}>
                        <label className={`flex min-h-11 cursor-pointer items-center gap-3 px-4 py-2 hover:bg-page ${n === 0 && !sel.has(o.id) ? "text-fg-muted" : ""}`}>
                          <input type="checkbox" checked={sel.has(o.id)} onChange={() => pick(f.id, o.id)} className="check" />
                          {f.id === "g" && <GenreIcon code={o.id} className="size-5 shrink-0" />}
                          <span className="flex-1 text-sm leading-snug">{o.label}</span>
                          <span className="text-xs text-fg-muted">{n.toLocaleString()}</span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
                {f.note && <p /* section-edge */ className="border-t border-line px-4 py-3 text-sm text-fg-muted">{f.note}</p>}
              </div>
            )}
          </div>
        );
      })}
      {toggles.map((t) => (
        <button
          key={t.label}
          type="button"
          aria-pressed={t.on}
          onClick={() => t.set(!t.on)}
          className={`chip px-3 text-sm ${t.on ? "border-fg" : "font-normal text-fg-muted"}`}
          title={t.title}
        >
          {t.label}
          <span className={`text-xs font-normal ${t.on ? "text-page" : "text-fg-muted"}`}>{t.count.toLocaleString()}</span>
        </button>
      ))}
      {filtering && (
        <button type="button" className="link min-h-9 text-sm" onClick={clearAll}>Clear filters</button>
      )}
    </div>
  );
}
