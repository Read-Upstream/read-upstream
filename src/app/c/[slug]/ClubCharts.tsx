import { tagsForTitle } from "@/lib/tags";
import { monthLabel } from "@/lib/history";
import type { Meeting } from "@/lib/types";

/**
 * "Our reading, in numbers": a few simple charts from the club's own record, for members to see
 * how the club reads. Built only from what the page already shows (books, ratings, years), so it
 * is safe for visitors too. Single-series bars in the accent colour; every bar carries its number
 * as text, and hovering a bar names it.
 */

const MIN_BOOKS = 3;

const one = (x: number) => (Math.round(x * 10) / 10).toFixed(1);
const ratingOf = (m: Meeting) => m.results.avg_stars || m.club_rating || null;

export function ClubCharts({ past, since }: { past: Meeting[]; since: string | null }) {
  // Oldest first, books only.
  const books = past.filter((m) => m.book_title).slice().sort((a, b) => a.date.localeCompare(b.date));
  if (books.length < MIN_BOOKS) {
    return books.length ? (
      <section className="mt-12" aria-labelledby="numbers">
        <h2 id="numbers" className="text-heading">Our reading, in numbers</h2>
        <p className="mt-2 text-fg-muted">
          Charts of what we read, how we rated it and what kinds of books we choose start after our {MIN_BOOKS === 3 ? "third" : `${MIN_BOOKS}th`} book.
        </p>
      </section>
    ) : null;
  }

  const rated = books.filter((m) => ratingOf(m));
  const avg = rated.length ? rated.reduce((s, m) => s + (ratingOf(m) as number), 0) / rated.length : null;
  const best = rated.length ? rated.reduce((a, b) => ((ratingOf(b) as number) > (ratingOf(a) as number) ? b : a)) : null;

  // Books a year. Books with no recorded date (date_precision "none") have no year.
  const dated = books.filter((m) => m.date_precision !== "none");
  const years = new Map<number, number>();
  for (const m of dated) {
    const y = Number(m.date.slice(0, 4));
    years.set(y, (years.get(y) ?? 0) + 1);
  }
  const yearRange = years.size ? range(Math.min(...years.keys()), Math.max(...years.keys())) : [];
  const perYear = yearRange.map((y) => ({ label: String(y), value: years.get(y) ?? 0 }));
  const fullYears = perYear.filter((y) => Number(y.label) < new Date().getUTCFullYear() && y.value > 0);
  const avgPerYear = fullYears.length ? fullYears.reduce((s, y) => s + y.value, 0) / fullYears.length : null;

  // Kinds of books: the category tags used across the site. A book can carry up to three, so it counts under each.
  const kinds = new Map<string, number>();
  let untyped = 0;
  for (const m of books) {
    const tags = tagsForTitle(m.book_title);
    if (!tags.length) untyped++;
    for (const t of tags) kinds.set(t.label, (kinds.get(t.label) ?? 0) + 1);
  }
  const typed = books.length - untyped;
  const kindRows = [...kinds.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([label, n]) => ({ label, value: n }));

  // Ratings, the last 12 rated books, oldest first.
  const recent = rated.slice(-12);

  return (
    <section className="mt-12" aria-labelledby="numbers">
      <h2 id="numbers" className="text-heading">Our reading, in numbers</h2>

      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Tile label="Books read" value={String(books.length)} note={since ? `since ${monthLabel(since)}` : "so far"} />
        <Tile label="Average rating" value={avg != null ? `${one(avg)} ★` : "–"} note={avg != null ? `across ${rated.length} rated ${rated.length === 1 ? "book" : "books"}` : "once books are rated"} />
        <Tile label="Books a year" value={avgPerYear != null ? one(avgPerYear) : "–"} note={avgPerYear != null ? `average of ${fullYears.length} full ${fullYears.length === 1 ? "year" : "years"}` : "after a full year"} />
        <Tile label="Favourite so far" value={best ? `${one(ratingOf(best) as number)} ★` : "–"} note={best ? best.book_title! : "once books are rated"} serifNote />
      </div>

      <div className="mt-6 grid gap-4 @xl:grid-cols-2">
        {perYear.length > 1 && (
          <figure className="card p-5">
            <figcaption className="serif text-subheading">Books read each year</figcaption>
            <Columns rows={perYear} unit="book" />
          </figure>
        )}
        {recent.length >= 2 && (
          <figure className="card p-5">
            <figcaption className="serif text-subheading">How we rated {recent.length < rated.length ? `our last ${recent.length} books` : "each book"}</figcaption>
            <Bars
              rows={recent.map((m) => ({ label: m.book_title!, value: ratingOf(m) as number, note: `No. ${m.number}` }))}
              max={5}
              format={(v) => `${one(v)} ★`}
            />
            <p className="mt-3 text-xs text-fg-muted">Out of 5 stars, oldest first.</p>
          </figure>
        )}
        {kindRows.length > 0 && (
          <figure className="card p-5 @xl:col-span-2">
            <figcaption className="serif text-subheading">What kinds of books we read</figcaption>
            <Bars rows={kindRows} max={Math.max(...kindRows.map((r) => r.value))} format={(v) => `${v} of ${typed}`} />
            <p className="mt-3 text-xs text-fg-muted">
              Category tags of the {typed} {typed === 1 ? "book" : "books"} we&rsquo;ve read that are tagged; a book can have up to three.
              {untyped > 0 ? ` ${untyped} more ${untyped === 1 ? "isn't" : "aren't"} tagged yet.` : ""}
            </p>
          </figure>
        )}
      </div>
    </section>
  );
}

function range(a: number, b: number) {
  return Array.from({ length: b - a + 1 }, (_, i) => a + i);
}

function Tile({ label, value, note, serifNote = false }: { label: string; value: string; note: string; serifNote?: boolean }) {
  return (
    <div className="card p-4">
      <p className="eyebrow">{label}</p>
      <p className="serif mt-1 text-headline leading-none">{value}</p>
      <p className={`mt-2 line-clamp-2 text-xs text-fg-muted ${serifNote ? "serif text-sm italic" : ""}`}>{note}</p>
    </div>
  );
}

/** Vertical columns, one per year: the count on top, the year underneath. */
function Columns({ rows, unit }: { rows: { label: string; value: number }[]; unit: string }) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  // Many years: label every other one so they don't collide.
  const every = rows.length > 10 ? 2 : 1;
  return (
    <>
      <div className="mt-4 flex h-40 items-end gap-0.5 border-b border-line-strong" role="img" aria-label={rows.map((r) => `${r.label}: ${r.value} ${r.value === 1 ? unit : `${unit}s`}`).join(", ")}>
        {rows.map((r) => (
          <div key={r.label} className="group flex h-full min-w-0 flex-1 flex-col justify-end" title={`${r.label}: ${r.value} ${r.value === 1 ? unit : `${unit}s`}`}>
            <span className="text-center text-xs text-fg-muted">{r.value || ""}</span>
            <span className="mx-auto w-full max-w-8 rounded-t-sm bg-accent transition-opacity group-hover:opacity-80" style={{ height: `${(r.value / max) * 85}%` }} />
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-0.5" aria-hidden="true">
        {rows.map((r, i) => (
          <span key={r.label} className="min-w-0 flex-1 text-center text-xs text-fg-muted">{i % every === 0 || i === rows.length - 1 ? `’${r.label.slice(2)}` : ""}</span>
        ))}
      </div>
    </>
  );
}

/** Horizontal bars with the label on the left and the number on the right. */
function Bars({ rows, max, format }: { rows: { label: string; value: number; note?: string }[]; max: number; format: (v: number) => string }) {
  return (
    <ul className="mt-4 space-y-2">
      {rows.map((r, i) => (
        <li key={`${r.label}-${i}`} className="grid grid-cols-[minmax(0,10rem)_1fr_auto] items-center gap-3 text-sm" title={`${r.label}${r.note ? ` (${r.note})` : ""}: ${format(r.value)}`}>
          <span className="truncate">{r.label}</span>
          <span className="h-3 rounded-sm bg-line/60">
            <span className="block h-full rounded-sm bg-accent" style={{ width: `${Math.max(2, (r.value / max) * 100)}%` }} />
          </span>
          <span className="tabular-nums text-fg-muted">{format(r.value)}</span>
        </li>
      ))}
    </ul>
  );
}
