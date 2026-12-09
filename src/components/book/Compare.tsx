import Link from "next/link";
import { Cover } from "@/components/Cover";
import { type Book, bookHref, campsFor, coverFor, isPublicDomain, readWithKids, yearLabel } from "@/lib/books";
import { analysisFor } from "@/lib/book-page";
import { guideFor } from "@/data/book-guides";
import { enrichmentFor } from "@/lib/book-enrichment";

/** Side by side facts for two to four candidate books (P14). */
export function compareRows(b: Book) {
  const an = analysisFor(b.slug);
  const g = guideFor(b.slug);
  const e = enrichmentFor(b.id);
  const words = an?.words ?? g?.facts?.words ?? null;
  const pages = g?.facts?.pages ?? e?.pages ?? null;
  return {
    Published: b.y !== null ? yearLabel(b.y) : "—",
    "Best-book lists": `${b.l.length} of 26`,
    "Kinds of judges": `${campsFor(b).filter((c) => c.on.length).length} of 5`,
    Length: words ? `${Math.round(words / 1000)}k words` : pages ? `About ${pages} pages` : "—",
    "Reading time": words ? `${(words / 250 / 60).toFixed(1)} h` : pages ? `About ${Math.round((pages * 275) / 250 / 60)} h` : "—",
    "Reading level": an ? `Grade ${an.difficulty.fk_grade.toFixed(0)}` : "—",
    "With kids": g ? g.kids.short : readWithKids(b) ? "On kids’ lists" : "—",
    "Free copy": isPublicDomain(b) ? "Yes, public domain" : "No",
    "Club guide": g ? "Yes" : "Not yet",
  } as Record<string, string>;
}

export function CompareTable({ books, actions }: { books: Book[]; actions?: (b: Book) => React.ReactNode }) {
  const rows = books.map(compareRows);
  const keys = Object.keys(rows[0] ?? {});
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[36rem] table-fixed text-sm">
        <thead>
          <tr>
            <th className="w-32" />
            {books.map((b) => (
              <th key={b.id} className="px-2 pb-3 text-left align-bottom font-normal">
                <Link href={bookHref(b)} className="group block">
                  <Cover src={coverFor(b)} title={b.t} author={b.a} className="w-20 text-[8px]" />
                  <span className="mt-2 block font-semibold group-hover:underline">{b.t}</span>
                  <span className="block text-xs text-fg-muted">{b.a}</span>
                </Link>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {keys.map((k) => (
            <tr key={k} className="border-t border-line">
              <th scope="row" className="py-2 pr-2 text-left font-semibold">{k}</th>
              {rows.map((r, i) => <td key={books[i].id} className="px-2 py-2">{r[k]}</td>)}
            </tr>
          ))}
          {actions && (
            <tr className="border-t border-line">
              <td />
              {books.map((b) => <td key={b.id} className="px-2 py-3 align-top">{actions(b)}</td>)}
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
