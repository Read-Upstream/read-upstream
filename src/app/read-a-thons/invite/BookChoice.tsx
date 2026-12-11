"use client";

import { useEffect, useRef, useState } from "react";
import { BookPicker } from "@/components/BookPicker";
import { CoverBox } from "@/components/BookTile";
import { Cover } from "@/components/Cover";
import { fold } from "@/lib/book-search";
import { MAX_PAGES, MIN_PAGES, WORDS_PER_PAGE } from "@/lib/book-marathon";
import { MARATHONS, fmtHours, readingHours, type Marathon } from "@/lib/marathons";
import { daysUntil } from "@/lib/seasons";

/** The book a read-a-thon reads: a curated one by id, or any book found by search with its page count. */
export type Choice =
  | { kind: "curated"; id: string }
  | { kind: "own"; title: string; author: string; cover?: string; pages: string; found: "yes" | "no" | "looking" };

const SHELVES: Marathon["shelf"][] = ["Seasonal", "Scripture", "Classics", "Kids today"];

function shelfOf(shelf: Marathon["shelf"], now: Date) {
  const ms = MARATHONS.filter((m) => (shelf === "Seasonal" ? Boolean(m.season) : m.shelf === shelf));
  return shelf === "Seasonal" ? [...ms].sort((a, b) => daysUntil(a.season, now) - daysUntil(b.season, now)) : ms;
}

const hoursLine = (m: Marathon) => `${m.estimated ? "About " : ""}${fmtHours(readingHours(m.words))} hours · ${m.presets[0].name}`;
const authorOf = (m: Marathon) => (m.shelf === "Scripture" ? null : m.tradition);
const sameTitle = (a: string, b: string) => fold(a).replace(/^(the|a|an) /, "") === fold(b).replace(/^(the|a|an) /, "");

/**
 * Step one of the invite: search for any book, or choose one of the popular read-a-thon books from a window
 * laid out like the shelves on /read-a-thons (Jordan, 11 Dec). A searched book that is one of the popular ones
 * gets its ready-made plan.
 */
export function BookChoice({
  value,
  onChange,
  covers,
  err,
}: {
  value: Choice | null;
  onChange: (c: Choice | null) => void;
  covers: Record<string, string | null>;
  err?: { field: string; message: string };
}) {
  const [searching, setSearching] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const own = value?.kind === "own" ? value : null;

  // Look up the page count for a searched book; the organizer can change it.
  const lookup = own?.found === "looking" ? own : null;
  const change = useRef(onChange);
  useEffect(() => {
    change.current = onChange;
  });
  useEffect(() => {
    if (!lookup) return;
    const ctl = new AbortController();
    fetch(`/api/book-pages?${new URLSearchParams({ title: lookup.title, author: lookup.author })}`, { signal: ctl.signal })
      .then((r) => (r.ok ? r.json() : { pages: null }))
      .then((j: { pages: number | null }) =>
        change.current({ ...lookup, pages: j.pages ? String(j.pages) : "", found: j.pages ? "yes" : "no" }),
      )
      .catch(() => {
        if (!ctl.signal.aborted) change.current({ ...lookup, found: "no" });
      });
    return () => ctl.abort();
  }, [lookup]);

  function choosePopular(id: string) {
    dialog.current?.close();
    setSearching(false);
    onChange({ kind: "curated", id });
  }

  const modal = (
    <dialog
      ref={dialog}
      aria-labelledby="popular-h"
      className="m-auto max-h-[88vh] w-[min(72rem,calc(100vw-2rem))] overflow-y-auto rounded-lg border border-line bg-page p-5 text-fg backdrop:bg-fg/40 sm:p-8"
      onClick={(e) => e.target === dialog.current && dialog.current?.close()}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="popular-h" className="text-headline">Popular read-a-thon books</h2>
          <p className="mt-1 text-fg-muted">Each one has a ready-made reading plan, split by hand into chunks.</p>
        </div>
        <button type="button" className="btn-quiet btn-sm shrink-0" onClick={() => dialog.current?.close()}>
          Close
        </button>
      </div>
      {SHELVES.map((shelf) => (
        <section key={shelf} className="mt-8" aria-labelledby={`pick-${shelf}`}>
          <h3 id={`pick-${shelf}`} className="text-heading">{shelf}</h3>
          <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4 lg:grid-cols-6">
            {shelfOf(shelf, new Date()).map((m) => (
              <li key={m.id} className="text-sm">
                <button type="button" onClick={() => choosePopular(m.id)} className="group block w-full text-left">
                  <CoverBox className="transition-opacity group-hover:opacity-90">
                    <Cover src={covers[m.id] ?? null} title={m.title} author={authorOf(m)} className="w-full" />
                  </CoverBox>
                  {m.season && <p className="eyebrow mt-2">{m.season}</p>}
                  <p className={`${m.season ? "mt-0.5" : "mt-2"} line-clamp-2 leading-tight font-semibold group-hover:underline`}>{m.title}</p>
                  <p className="mt-0.5 line-clamp-1 text-xs text-fg-muted">{hoursLine(m)}</p>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </dialog>
  );

  const curated = value?.kind === "curated" ? MARATHONS.find((m) => m.id === value.id) : undefined;

  if (curated || own) {
    const title = curated ? curated.title : own!.title;
    const pagesN = Number(own?.pages);
    const hours = own && pagesN >= MIN_PAGES ? fmtHours(readingHours(pagesN * WORDS_PER_PAGE)) : null;
    return (
      <div>
        <input type="hidden" name="marathonId" value={curated ? curated.id : "own"} />
        <div className="flex items-start gap-4">
          <Cover
            src={curated ? (covers[curated.id] ?? null) : (own!.cover ?? null)}
            title={title}
            author={curated ? authorOf(curated) : own!.author}
            className="w-16 shrink-0"
          />
          <div className="min-w-0">
            <p className="serif text-subheading leading-tight">{title}</p>
            {curated ? (
              <p className="text-fg-muted">{hoursLine(curated)} · ready-made plan</p>
            ) : (
              <p className="text-fg-muted">
                {own!.author}
                {hours ? `${own!.author ? " · " : ""}about ${hours} hours read aloud` : ""}
              </p>
            )}
            <button type="button" onClick={() => onChange(null)} className="mt-1 text-sm font-semibold underline">
              Choose a different book
            </button>
          </div>
        </div>
        {own && (
          <div className="mt-4 max-w-xs">
            <input type="hidden" name="bookTitle" value={own.title} />
            <input type="hidden" name="bookAuthor" value={own.author} />
            <label htmlFor="f-bookPages" className="label">Pages</label>
            <input
              id="f-bookPages"
              name="bookPages"
              type="number"
              inputMode="numeric"
              min={MIN_PAGES}
              max={MAX_PAGES}
              className="field"
              value={own.pages}
              disabled={own.found === "looking"}
              onChange={(e) => onChange({ ...own, pages: e.target.value })}
            />
            <p className="mt-1 text-sm text-fg-muted">
              {own.found === "looking"
                ? "Looking up the page count…"
                : own.found === "yes"
                  ? "From library records. Change it if your copy is different."
                  : "We couldn’t find it. Add the page count from your copy."}{" "}
              The plan and times come from this.
            </p>
            {err?.field === "bookPages" && <p role="alert" className="mt-1 font-semibold">{err.message}</p>}
          </div>
        )}
        {modal}
      </div>
    );
  }

  return (
    <div>
      <p className="label">Book</p>
      <div className="flex flex-wrap gap-3">
        <button type="button" className={searching ? "btn-primary" : "btn-secondary"} aria-expanded={searching} onClick={() => setSearching((x) => !x)}>
          Search a book
        </button>
        <button type="button" className="btn-secondary" onClick={() => dialog.current?.showModal()}>
          Choose a popular read-a-thon book
        </button>
      </div>
      {err?.field === "marathonId" && <p role="alert" className="mt-2 font-semibold">{err.message}</p>}
      {searching && (
        <div className="mt-4">
          <BookPicker
            forKids={false}
            showTop={false}
            value={null}
            onPick={(b) => {
              if (!b) return;
              const known = MARATHONS.find((m) => sameTitle(m.title, b.title));
              if (known) return choosePopular(known.id);
              onChange({ kind: "own", title: b.title, author: b.author, cover: b.cover, pages: "", found: "looking" });
            }}
          />
        </div>
      )}
      {modal}
    </div>
  );
}
