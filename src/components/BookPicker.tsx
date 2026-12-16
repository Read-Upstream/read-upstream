"use client";

import { useEffect, useMemo, useState } from "react";
import { Cover } from "./Cover";
import { catalogCover } from "@/lib/covers";
import booksData from "@/data/books.json";
import { fold, matchScore, sameBookKey, type FoundBook } from "@/lib/book-search";

type B = { id: number; t: string; a: string; y?: number; c?: number; isbn?: string; l: string[]; k?: boolean };
type L = { id: string; audience: string };
/** `cover` is only for showing the choice here; the server finds the cover it keeps. */
export type PickedBook = { title: string; author: string; cover?: string };

const lists = booksData.lists as L[];
const books = booksData.books as B[];
const aud = new Map(lists.map((l) => [l.id, l.audience]));
const kidsCount = (b: B) => b.l.filter((id) => aud.get(id) === "kids").length;
const adultCount = (b: B) => b.l.filter((id) => aud.get(id) === "adult").length;
const isKidsBook = (b: B) => b.k === true || (b.k !== false && kidsCount(b) > adultCount(b));
const catalogKeys = new Set(books.map((b) => sameBookKey(b.t, b.a)));
const coverOf = (b: B, size: "S" | "M" = "M") => catalogCover(b, size);

/** Books beyond the catalog for a query, after a pause in typing; [] while waiting or if the search fails. */
function useBeyondCatalog(q: string) {
  const [found, setFound] = useState<{ q: string; books: FoundBook[] }>({ q: "", books: [] });
  useEffect(() => {
    const query = q.trim();
    if (fold(query).length < 3) return;
    const ctl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/book-search?${new URLSearchParams({ q: query })}`, { signal: ctl.signal })
        .then((r) => (r.ok ? r.json() : { books: [] }))
        .then((j: { books?: FoundBook[] }) => setFound({ q: query, books: j.books ?? [] }))
        .catch(() => {});
    }, 300);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [q]);
  const searching = fold(q.trim()).length >= 3 && found.q !== q.trim();
  return { books: found.q === q.trim() ? found.books : [], searching };
}

/**
 * Choose a book: the books most trusted lists agree on (for kids or grown-ups), a forgiving search across all of
 * them and, beyond the lists, Open Library and Google Books; or any title typed in.
 */
export function BookPicker({
  forKids,
  value,
  onPick,
  showTop = true,
}: {
  forKids: boolean;
  /** The row of books on the most lists, shown before anything is typed. */
  showTop?: boolean;
  value: PickedBook | null;
  onPick: (b: PickedBook | null) => void;
}) {
  const [q, setQ] = useState("");
  const [author, setAuthor] = useState("");

  const top = useMemo(
    () =>
      books
        .filter((b) => (forKids ? isKidsBook(b) : !isKidsBook(b) && b.a))
        .sort((x, y) => y.l.length - x.l.length || x.t.localeCompare(y.t))
        .slice(0, 12),
    [forKids],
  );

  const results = useMemo(() => {
    if (fold(q).length < 2) return [];
    return books
      .map((b) => ({ b, score: matchScore(q, b.t, b.a) }))
      .filter((r) => r.score > 0)
      .sort(
        (x, y) =>
          y.score - x.score ||
          (isKidsBook(y.b) === forKids ? 1 : 0) - (isKidsBook(x.b) === forKids ? 1 : 0) ||
          y.b.l.length - x.b.l.length,
      )
      .slice(0, 8)
      .map((r) => r.b);
  }, [q, forKids]);

  const beyond = useBeyondCatalog(q);
  const more = beyond.books.filter((f) => !catalogKeys.has(sameBookKey(f.title, f.author))).slice(0, 6);

  if (value) {
    const known = books.find((b) => b.t === value.title);
    return (
      <div className="flex items-center gap-4">
        <Cover src={known ? coverOf(known) : (value.cover ?? null)} title={value.title} author={value.author} className="w-16" />
        <div className="min-w-0">
          <p className="serif text-subheading leading-tight">{value.title}</p>
          {value.author && <p className="text-fg-muted">{value.author}</p>}
          <button type="button" onClick={() => onPick(null)} className="mt-1 text-sm font-semibold underline">
            Choose a different book
          </button>
        </div>
      </div>
    );
  }

  const typed = fold(q).replace(/^(the|a|an) /, "");
  const exact = [...results.map((b) => b.t), ...more.map((f) => f.title)].some((t) => fold(t).replace(/^(the|a|an) /, "") === typed);

  return (
    <div>
      <label htmlFor="book-q" className="label">Search the book lists, or type any title</label>
      <input
        id="book-q"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={forKids ? "e.g. Charlotte’s Web" : "e.g. East of Eden"}
        autoComplete="off"
        className="field"
      />

      {q.trim().length >= 2 ? (
        <ul className="result-list mt-3">
          {results.map((b) => (
            <li key={b.t + b.a}>
              <button
                type="button"
                onClick={() => onPick({ title: b.t, author: b.a, cover: coverOf(b) ?? undefined })}
                className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-page"
              >
                <Cover src={coverOf(b, "S")} title={b.t} author={b.a} className="w-9" />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold leading-tight">{b.t}</span>
                  <span className="block text-sm text-fg-muted">
                    {b.a}
                    {b.y ? `, ${b.y}` : ""} · on {b.l.length} {b.l.length === 1 ? "list" : "lists"}
                  </span>
                </span>
              </button>
            </li>
          ))}
          {more.map((f) => (
            <li key={`${f.source}:${f.title}:${f.author}`}>
              <button
                type="button"
                onClick={() => onPick({ title: f.title, author: f.author, cover: f.cover })}
                className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-page"
              >
                <Cover src={f.cover ?? null} title={f.title} author={f.author} className="w-9" />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold leading-tight">{f.title}</span>
                  <span className="block text-sm text-fg-muted">
                    {f.author}
                    {f.year ? `, ${f.year}` : ""}
                  </span>
                </span>
              </button>
            </li>
          ))}
          {beyond.searching && <li className="px-3 py-2 text-sm text-fg-muted" aria-live="polite">Searching more books…</li>}
          {!exact && !beyond.searching && (
            <li className="space-y-2 p-3">
              <p className="text-sm">
                Not here? Use <span className="serif italic">&ldquo;{q.trim()}&rdquo;</span> anyway.
              </p>
              <div className="flex flex-wrap gap-2">
                <input
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  placeholder="Author (optional)"
                  aria-label="Author"
                  className="field max-w-xs flex-1"
                />
                <button type="button" className="btn-secondary" onClick={() => onPick({ title: q.trim(), author: author.trim() })}>
                  Use this title
                </button>
              </div>
            </li>
          )}
        </ul>
      ) : showTop && (
        <div className="mt-4">
          <p className="text-sm font-semibold">On the most lists {forKids ? "for kids" : "for grown-ups"}</p>
          <ul className="mt-2 flex gap-3 relative overflow-x-auto pb-2">
            {top.map((b) => (
              <li key={b.t} className="w-24 shrink-0">
                <button type="button" onClick={() => onPick({ title: b.t, author: b.a })} className="block w-full text-left">
                  <Cover src={coverOf(b)} title={b.t} author={b.a} className="w-full" />
                  <span className="mt-1 line-clamp-2 block text-sm leading-tight font-semibold">{b.t}</span>
                  <span className="block text-xs text-fg-muted">On {b.l.length} lists</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
