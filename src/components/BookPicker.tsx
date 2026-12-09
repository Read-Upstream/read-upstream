"use client";

import { useMemo, useState } from "react";
import { Cover } from "./Cover";
import { coverFromId, coverFromIsbn } from "@/lib/covers";
import booksData from "@/data/books.json";

type B = { t: string; a: string; y?: number; c?: number; isbn?: string; l: string[]; k?: boolean };
type L = { id: string; audience: string };
export type PickedBook = { title: string; author: string };

const lists = booksData.lists as L[];
const books = booksData.books as B[];
const aud = new Map(lists.map((l) => [l.id, l.audience]));
const kidsCount = (b: B) => b.l.filter((id) => aud.get(id) === "kids").length;
const adultCount = (b: B) => b.l.filter((id) => aud.get(id) === "adult").length;
const isKidsBook = (b: B) => b.k === true || (b.k !== false && kidsCount(b) > adultCount(b));
const norm = (s: string) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase();

/**
 * Choose a book: the books most trusted lists agree on (for kids or grown-ups),
 * a search across all of them, or any title typed in.
 */
export function BookPicker({
  forKids,
  value,
  onPick,
}: {
  forKids: boolean;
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
    const n = norm(q.trim());
    if (n.length < 2) return [];
    return books
      .filter((b) => norm(b.t).includes(n) || norm(b.a ?? "").includes(n))
      .sort((x, y) => {
        const xs = norm(x.t).startsWith(n) ? 1 : 0;
        const ys = norm(y.t).startsWith(n) ? 1 : 0;
        return ys - xs || (isKidsBook(y) === forKids ? 1 : 0) - (isKidsBook(x) === forKids ? 1 : 0) || y.l.length - x.l.length;
      })
      .slice(0, 8);
  }, [q, forKids]);

  if (value) {
    const known = books.find((b) => b.t === value.title);
    return (
      <div className="flex items-center gap-4">
        <Cover src={known ? coverFromId(known.c) ?? coverFromIsbn(known.isbn) : null} title={value.title} author={value.author} className="w-16 text-[8px]" />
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

  const exact = results.some((b) => norm(b.t) === norm(q.trim()));

  return (
    <div>
      <label htmlFor="book-q" className="label">Search the book lists, or type any title</label>
      <input
        id="book-q"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={forKids ? "Charlotte’s Web" : "East of Eden"}
        autoComplete="off"
        className="field"
      />

      {q.trim().length >= 2 ? (
        <ul className="mt-3 divide-y divide-line rounded-lg border border-line bg-surface">
          {results.map((b) => (
            <li key={b.t + b.a}>
              <button
                type="button"
                onClick={() => onPick({ title: b.t, author: b.a })}
                className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-page"
              >
                <Cover src={coverFromId(b.c, "S") ?? coverFromIsbn(b.isbn, "S")} title={b.t} author={b.a} className="w-9 text-[5px]" />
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
          {!exact && (
            <li className="space-y-2 p-3">
              <p className="text-sm">
                Not on the lists? Use <span className="serif italic">&ldquo;{q.trim()}&rdquo;</span> anyway.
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
      ) : (
        <div className="mt-4">
          <p className="text-sm font-semibold">On the most lists {forKids ? "for kids" : "for grown-ups"}</p>
          <ul className="mt-2 flex gap-3 overflow-x-auto pb-2">
            {top.map((b) => (
              <li key={b.t} className="w-24 shrink-0">
                <button type="button" onClick={() => onPick({ title: b.t, author: b.a })} className="block w-full text-left">
                  <Cover src={coverFromId(b.c) ?? coverFromIsbn(b.isbn)} title={b.t} author={b.a} className="w-full text-[8px]" />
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
