"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type Row = { slug: string; t: string; a: string; n: number };
const norm = (s: string) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Search the lists and add a book to the shortlist (kept in the URL). */
export function Picker({ books, current }: { books: Row[]; current: string[] }) {
  const [q, setQ] = useState("");
  const router = useRouter();
  const hits = useMemo(() => {
    const k = norm(q.trim());
    if (k.length < 2) return [];
    return books.filter((b) => !current.includes(b.slug) && (norm(b.t).includes(k) || norm(b.a).includes(k))).sort((a, b) => b.n - a.n).slice(0, 8);
  }, [q, books, current]);
  return (
    <div>
      <label htmlFor="pick-q" className="label">Add a book</label>
      <input id="pick-q" className="field" type="search" placeholder="Title or author" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
      {hits.length > 0 && (
        <ul className="mt-2 divide-y divide-line rounded-md border border-line bg-surface">
          {hits.map((b) => (
            <li key={b.slug}>
              <button
                type="button"
                className="flex w-full items-baseline justify-between gap-3 px-3 py-2 text-left hover:bg-page"
                onClick={() => { setQ(""); router.push(`/books/choose?b=${[...current, b.slug].join(",")}`, { scroll: false }); }}
              >
                <span><span className="font-semibold">{b.t}</span> <span className="text-sm text-fg-muted">{b.a}</span></span>
                <span className="shrink-0 text-xs text-fg-muted">{b.n} {b.n === 1 ? "list" : "lists"}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
