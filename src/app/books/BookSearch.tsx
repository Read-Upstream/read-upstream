"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

type Row = { slug: string; t: string; a: string; n: number };

const norm = (s: string) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function BookSearch({ books }: { books: Row[] }) {
  const [q, setQ] = useState("");
  const hits = useMemo(() => {
    const k = norm(q.trim());
    if (k.length < 2) return [];
    return books
      .filter((b) => norm(b.t).includes(k) || norm(b.a).includes(k))
      .sort((a, b) => b.n - a.n)
      .slice(0, 12);
  }, [q, books]);
  return (
    <div>
      <label htmlFor="book-q" className="label">Find a book</label>
      <input id="book-q" className="field" type="search" placeholder="Title or author" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
      {hits.length > 0 && (
        <ul className="mt-2 divide-y divide-line rounded-md border border-line bg-surface">
          {hits.map((b) => (
            <li key={b.slug}>
              <Link href={`/books/${b.slug}`} className="flex items-baseline justify-between gap-3 px-3 py-2 hover:bg-page">
                <span><span className="font-semibold">{b.t}</span> <span className="text-sm text-fg-muted">{b.a}</span></span>
                <span className="shrink-0 text-xs text-fg-muted">{b.n === 0 ? "added by a club" : `${b.n} ${b.n === 1 ? "list" : "lists"}`}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {q.trim().length >= 2 && hits.length === 0 && <p className="help">No book in the catalog matches that.</p>}
    </div>
  );
}
