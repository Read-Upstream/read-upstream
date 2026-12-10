"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import data from "@/data/books.json";
import { Cover } from "@/components/Cover";
import { coverFromId, coverFromIsbn } from "@/lib/covers";
import Link from "next/link";
import { BOOKS as BOOK_PAGES, LIST_SHORT } from "@/lib/books";
import { ERAS, GENRE_OPTIONS, KINDS, LENGTHS, REGIONS, type Facts, type Option } from "@/lib/catalog-facts";

const SLUG = new Map(BOOK_PAGES.map((b) => [b.id, b.slug]));

type List = { id: string; name: string; by: string; url: string | null; audience: string; note?: string };
type Book = {
  id: number; t: string; a: string; y: number | null; l: string[];
  amz?: string; aud?: string; isbn?: string; c?: number; k?: boolean; topic?: string; hrs?: number;
  /** Club books only: where the page and cover live. */
  slug?: string; cover?: string | null; clubs?: number;
};

/** A book a club added that isn't on any best-book list (src/lib/club-books.ts). */
export type ClubRow = { id: number; slug: string; t: string; a: string; y: number | null; cover: string | null; clubs: number; facts: Facts };

const CLUB_LIST: List = {
  id: "clubs",
  name: "Read Upstream clubs",
  by: "Every book a club here has read, scheduled or proposed",
  url: null,
  audience: "all",
  note: "This list grows on its own: when a club records a meeting, pastes in its reading history or a member proposes a book, the book joins.",
};
const LISTS = [CLUB_LIST, ...(data.lists as List[])];
const STATIC_BOOKS = data.books as Book[];
const BY_ID = new Map(LISTS.map((l) => [l.id, l]));
const SHORT: Record<string, string> = { ...LIST_SHORT, clubs: "Read Upstream clubs" };
const KIDS_LISTS = new Set(LISTS.filter((l) => l.audience === "kids").map((l) => l.id));
const isKids = (b: Book) => (b.k !== undefined ? b.k : b.l.every((id) => KIDS_LISTS.has(id)));

const GROUPS: { title: string; ids: string[] }[] = [
  { title: "Clubs", ids: ["clubs"] },
  { title: "Foundation", ids: LISTS.filter((l) => l.id === "21cpf").map((l) => l.id) },
  { title: "For adults", ids: LISTS.filter((l) => l.id !== "21cpf" && l.id !== "clubs" && l.audience !== "kids").map((l) => l.id) },
  { title: "For kids", ids: LISTS.filter((l) => l.audience === "kids").map((l) => l.id) },
];

type FilterId = "g" | "e" | "r" | "n" | "k";
const FILTERS: { id: FilterId; title: string; options: Option[]; note?: string }[] = [
  { id: "g", title: "Genre", options: GENRE_OPTIONS },
  { id: "k", title: "Fiction or not", options: KINDS },
  { id: "e", title: "Era", options: ERAS, note: "When the book was first published." },
  { id: "r", title: "From", options: REGIONS, note: "Country of origin from Wikidata, or the author's country. Books we can't place yet are left out while this is on." },
  { id: "n", title: "Length", options: LENGTHS, note: "Page counts from Open Library (a typical edition)." },
];
type Picked = Record<FilterId, Set<string>>;
const NONE = (): Picked => ({ g: new Set(), e: new Set(), r: new Set(), n: new Set(), k: new Set() });

function matches(f: Facts | undefined, picked: Picked, free: boolean, skip?: FilterId) {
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

const PAGE = 50;

function year(y: number | null) {
  if (y === null || y === undefined) return "";
  return y < 0 ? `${-y} BC` : String(y);
}

type Props = { facts: Record<number, Facts>; clubListed: number[]; clubBooks: ClubRow[] };

export function ListsClient({ facts, clubListed, clubBooks }: Props) {
  const { BOOKS, FACTS } = useMemo(() => {
    const listed = new Set(clubListed);
    const books: Book[] = STATIC_BOOKS.map((b) => (listed.has(b.id) ? { ...b, l: [...b.l, "clubs"] } : b));
    const all: Record<number, Facts> = { ...facts };
    for (const c of clubBooks) {
      books.push({ id: c.id, t: c.t, a: c.a, y: c.y, l: ["clubs"], slug: c.slug, cover: c.cover, clubs: c.clubs, k: c.facts.g === "K" || c.facts.g === "Y" });
      all[c.id] = c.facts;
    }
    return { BOOKS: books, FACTS: all };
  }, [facts, clubListed, clubBooks]);
  const [picked, setPicked] = useState<Picked>(NONE);
  const [free, setFree] = useState(false);
  const [on, setOn] = useState<Set<string>>(() => new Set(LISTS.map((l) => l.id)));
  const [who, setWho] = useState<"all" | "adults" | "kids">("all");
  const [q, setQ] = useState("");
  const [shown, setShown] = useState(PAGE);
  const [open, setOpen] = useState<string | null>(null);

  // Books on the chosen lists, for the chosen readers, matching the search: what the filters narrow down.
  const base = useMemo(() => {
    const query = q.trim().toLowerCase();
    return BOOKS.map((b) => ({ b, hits: b.l.filter((id) => on.has(id)) }))
      .filter(({ hits }) => hits.length > 0)
      .filter(({ b }) => (who === "all" ? true : who === "kids" ? isKids(b) : !isKids(b)))
      .filter(({ b }) => !query || b.t.toLowerCase().includes(query) || b.a.toLowerCase().includes(query));
  }, [BOOKS, on, who, q]);

  const ranked = useMemo(
    () =>
      base
        .filter(({ b }) => matches(FACTS[b.id], picked, free))
        .sort((x, y) => y.hits.length - x.hits.length || y.b.l.length - x.b.l.length || x.b.t.localeCompare(y.b.t)),
    [base, FACTS, picked, free],
  );

  // For each filter, how many books each option would show, given every other filter.
  const counts = useMemo(() => {
    const out = {} as Record<FilterId | "free", Map<string, number>>;
    for (const { id } of FILTERS) {
      const m = new Map<string, number>();
      for (const { b } of base) {
        const f = FACTS[b.id];
        if (!matches(f, picked, free, id)) continue;
        const v = f?.[id];
        for (const x of Array.isArray(v) ? v : v ? [v] : []) m.set(x, (m.get(x) ?? 0) + 1);
      }
      out[id] = m;
    }
    out.free = new Map([["1", base.filter(({ b }) => matches(FACTS[b.id], picked, true)).length]]);
    return out;
  }, [base, FACTS, picked, free]);

  const pick = (f: FilterId, id: string) => {
    setShown(PAGE);
    setPicked((p) => {
      const n = new Set(p[f]);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return { ...p, [f]: n };
    });
  };
  const clearFilter = (f: FilterId) => {
    setShown(PAGE);
    setPicked((p) => ({ ...p, [f]: new Set() }));
  };
  const filtering = free || FILTERS.some(({ id }) => picked[id].size > 0);
  const clearAll = () => {
    setShown(PAGE);
    setPicked(NONE());
    setFree(false);
  };

  const toggle = (id: string) => {
    setShown(PAGE);
    setOn((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  };
  const setGroup = (ids: string[], value: boolean) => {
    setShown(PAGE);
    setOn((s) => {
      const n = new Set(s);
      ids.forEach((id) => (value ? n.add(id) : n.delete(id)));
      return n;
    });
  };

  return (
    <div className="mt-8">
      <section aria-labelledby="choose">
        <h2 id="choose" className="sr-only">Choose lists</h2>
        <ListPicker on={on} open={open} setOpen={setOpen} toggle={toggle} setGroup={setGroup} />
      </section>

      <div className="sticky top-0 z-10 -mx-4 mt-6 border-y border-line bg-page/95 px-4 py-3 backdrop-blur">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="segmented grid grid-cols-3 sm:w-80" role="group" aria-label="Who the books are for">
            {(["all", "adults", "kids"] as const).map((w) => (
              <button
                key={w}
                type="button"
                aria-pressed={who === w}
                onClick={() => { setWho(w); setShown(PAGE); }}
                className="segment px-0 capitalize"
              >
                {w === "all" ? "All books" : w}
              </button>
            ))}
          </div>
          <label className="sr-only" htmlFor="q">Search titles and authors</label>
          <input id="q" value={q} onChange={(e) => { setQ(e.target.value); setShown(PAGE); }} placeholder="Search titles and authors" className="field sm:max-w-xs" />
          <p className="text-sm text-fg-muted sm:ml-auto" aria-live="polite">
            {ranked.length.toLocaleString()} {ranked.length === 1 ? "book" : "books"} on {on.size} of {LISTS.length} lists
          </p>
        </div>
        <FilterBar
          picked={picked}
          counts={counts}
          free={free}
          setFree={(v) => { setFree(v); setShown(PAGE); }}
          pick={pick}
          clearFilter={clearFilter}
          filtering={filtering}
          clearAll={clearAll}
        />
      </div>

      {on.size === 0 ? (
        <p className="mt-8">Turn on at least one list to see books.</p>
      ) : ranked.length === 0 && filtering ? (
        <p className="mt-8">
          No books match all of those filters.{" "}
          <button type="button" className="link" onClick={clearAll}>Clear filters</button>
        </p>
      ) : (
        <ol className="mt-4 divide-y divide-line">
          {ranked.slice(0, shown).map(({ b, hits }, i) => (
            <li key={b.id} className="flex gap-4 py-4">
              <span className="w-7 shrink-0 pt-1 text-right text-sm font-semibold text-fg-muted">{i + 1}</span>
              <Cover src={b.slug ? b.cover : coverFromId(b.c) ?? coverFromIsbn(b.isbn)} title={b.t} author={b.a} className="w-14 self-start text-[8px] sm:w-16" />
              <div className="min-w-0 flex-1">
                <h3 className="text-lg leading-snug"><Link href={`/books/${b.slug ?? SLUG.get(b.id)}`} className="hover:underline">{b.t}</Link></h3>
                <p className="text-fg-muted">
                  {b.a}
                  {b.y ? `, ${year(b.y)}` : ""}
                  {b.hrs ? ` · ${b.hrs} hours on Audible` : ""}
                </p>
                <p className="mt-1 text-sm">
                  <strong>On {hits.length} of your {on.size} lists:</strong>{" "}
                  <span className="text-fg-muted">{hits.map((id) => SHORT[id] ?? BY_ID.get(id)?.name).join(" · ")}</span>
                </p>
                {b.slug && (
                  <p className="mt-1 text-sm text-fg-muted">
                    New to the catalog: added by {b.clubs === 1 ? "a club" : `${b.clubs} clubs`} here, not yet on a best-book list.
                  </p>
                )}
                {(b.aud || b.amz) && (
                  <p className="mt-1 flex gap-4 text-sm font-semibold">
                    {b.aud && <a href={b.aud} className="underline" rel="noopener">Audible</a>}
                    {b.amz && <a href={b.amz} className="underline" rel="noopener">Amazon</a>}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
      {shown < ranked.length && (
        <button type="button" onClick={() => setShown((s) => s + PAGE * 2)} className="btn-secondary mt-4 w-full">
          Show more ({(ranked.length - shown).toLocaleString()} left)
        </button>
      )}

      <section className="mt-14" aria-labelledby="sources">
        <h2 id="sources" className="text-heading">Where the lists come from</h2>
        <p className="mt-2 max-w-2xl text-fg-muted">
          We link to each list rather than copy it. Amazon links carry no affiliate tags; we earn nothing from them.
        </p>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {LISTS.filter((l) => l.id !== "clubs").map((l) => (
            <li key={l.id} className="text-sm">
              {l.url ? <a href={l.url} className="link" rel="noopener">{l.name}</a> : <span className="font-semibold">{l.name}</span>}
              <span className="text-fg-muted">, {l.by}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

type PickerProps = {
  on: Set<string>;
  open: string | null;
  setOpen: (v: string | null) => void;
  toggle: (id: string) => void;
  setGroup: (ids: string[], value: boolean) => void;
};

function ListPicker({ on, open, setOpen, toggle, setGroup }: PickerProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, setOpen]);

  return (
    <div ref={ref} className="relative flex flex-wrap gap-2">
      {GROUPS.map((g) => {
        const count = g.ids.filter((id) => on.has(id)).length;
        const isOpen = open === g.title;
        const panelId = `lists-${g.title.replace(/\s+/g, "-").toLowerCase()}`;
        const summary = count === g.ids.length ? (g.ids.length === 1 ? "on" : "all on") : count === 0 ? "off" : `${count} of ${g.ids.length}`;
        return (
          <div key={g.title} className="flex-auto sm:relative sm:flex-none">
            <button
              type="button"
              aria-expanded={isOpen}
              aria-controls={panelId}
              onClick={() => setOpen(isOpen ? null : g.title)}
              className={`chip w-full justify-start px-3 text-sm font-normal ${count > 0 ? "border-fg" : "text-fg-muted"}`}
            >
              <span className="font-semibold">{g.title}</span>
              <span className={isOpen ? undefined : "text-fg-muted"}>{summary}</span>
              <svg aria-hidden="true" viewBox="0 0 12 12" className={`ml-auto h-3 w-3 shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`}>
                <path d="M2 4.5 6 8.5 10 4.5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            {isOpen && (
              <div
                id={panelId}
                className="absolute left-0 right-0 z-30 mt-2 max-h-[70vh] overflow-y-auto rounded-lg border-[1.5px] border-fg bg-surface shadow-lg sm:right-auto sm:w-[28rem]"
              >
                {g.ids.length > 1 && (
                  <div className="sticky top-0 flex items-center justify-between gap-3 border-b border-line bg-surface px-4 py-2">
                    <span className="eyebrow">{g.title}</span>
                    <span className="flex gap-4 text-sm">
                      <button type="button" className="link min-h-9" onClick={() => setGroup(g.ids, true)}>All on</button>
                      <button type="button" className="link min-h-9" onClick={() => setGroup(g.ids, false)}>All off</button>
                    </span>
                  </div>
                )}
                <ul className="py-1">
                  {g.ids.map((id) => {
                    const l = BY_ID.get(id)!;
                    return (
                      <li key={id}>
                        <label className="flex min-h-11 cursor-pointer items-start gap-3 px-4 py-2 hover:bg-page">
                          <input
                            type="checkbox"
                            checked={on.has(id)}
                            onChange={() => toggle(id)}
                            className="check mt-0.5"
                          />
                          <span className="text-sm leading-snug">
                            <span className="font-semibold">{l.name}</span>
                            <span className="text-fg-muted"> · {l.by}</span>
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
                {g.ids.length === 1 && BY_ID.get(g.ids[0])?.note && (
                  <p className="border-t border-line px-4 py-3 text-sm text-fg-muted">{BY_ID.get(g.ids[0])!.note}</p>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

type FilterBarProps = {
  picked: Picked;
  counts: Record<FilterId | "free", Map<string, number>>;
  free: boolean;
  setFree: (v: boolean) => void;
  pick: (f: FilterId, id: string) => void;
  clearFilter: (f: FilterId) => void;
  filtering: boolean;
  clearAll: () => void;
};

function FilterBar({ picked, counts, free, setFree, pick, clearFilter, filtering, clearAll }: FilterBarProps) {
  const [open, setOpen] = useState<FilterId | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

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
                <div className="sticky top-0 flex items-center justify-between gap-3 border-b border-line bg-surface px-4 py-2">
                  <span className="eyebrow">{f.title}</span>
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
                          <span className="flex-1 text-sm leading-snug">{o.label}</span>
                          <span className="text-xs text-fg-muted">{n.toLocaleString()}</span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
                {f.note && <p className="border-t border-line px-4 py-3 text-sm text-fg-muted">{f.note}</p>}
              </div>
            )}
          </div>
        );
      })}
      <button
        type="button"
        aria-pressed={free}
        onClick={() => setFree(!free)}
        className={`chip px-3 text-sm ${free ? "border-fg" : "font-normal text-fg-muted"}`}
        title="Public domain in the US: free ebooks and audiobooks"
      >
        Free to read
        <span className="text-xs font-normal opacity-75">{(counts.free.get("1") ?? 0).toLocaleString()}</span>
      </button>
      {filtering && (
        <button type="button" className="link min-h-9 text-sm" onClick={clearAll}>Clear filters</button>
      )}
    </div>
  );
}
