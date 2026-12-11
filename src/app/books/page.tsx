import Link from "next/link";
import type { Metadata } from "next";
import { shareMeta } from "@/lib/share";
import { BookGrid, BookTile } from "@/components/BookTile";
import { Cover } from "@/components/Cover";
import { allGuides } from "@/data/book-guides";
import { BOOKS, bookBySlug, bookHref, coverFor, LISTS } from "@/lib/books";
import { BookSearch } from "./BookSearch";
import { clubCatalog } from "@/lib/club-books";

/** Served from cache, refreshed at most once a minute. */
export const revalidate = 60;

export const metadata: Metadata = shareMeta({
  path: "/books",
  title: "Books for book clubs",
  description: "A page for every book on the best-book lists: how many lists name it, how long and hard it is, discussion questions and what other clubs thought.",
});

export default async function BooksPage() {
  const club = await clubCatalog().catch(() => ({ added: [] as Awaited<ReturnType<typeof clubCatalog>>["added"] }));
  const guides = allGuides();
  const guided = guides.map((g) => bookBySlug(g.slug)).filter((b) => !!b).sort((a, b) => b!.l.length - a!.l.length).slice(0, 12);
  const top = [...BOOKS].filter((b) => b.l.length >= 5).sort((a, b) => b.l.length - a.l.length || a.t.localeCompare(b.t));
  const index = [...BOOKS.map((b) => ({ slug: b.slug, t: b.t, a: b.a, n: b.l.length })), ...club.added.map((c) => ({ slug: c.slug, t: c.t, a: c.a, n: 0 }))];
  return (
    <div className="page py-10">
      <h1 className="text-title">Books for book clubs</h1>
      <p className="mt-3 max-w-2xl text-lg">
        A page for each of the {BOOKS.length.toLocaleString()} books on the {LISTS.length} lists we track: who recommends it, how long and
        how hard it is, questions for your meeting, and what other clubs thought. Plus {club.added.length.toLocaleString()} more that clubs
        here added themselves.
      </p>

      {/* The lists are how books are ranked, not a separate place to go: this is the way in (Jordan, 11 Dec). */}
      <Link href="/lists#choose" className="card-link mt-6 flex max-w-xl items-center justify-between gap-4 px-4 py-3">
        <span>
          <span className="font-semibold">Ranked by {LISTS.length} trusted book lists</span>
          <span className="block text-sm text-fg-muted">Turn lists on and off, filter by genre, era and length.</span>
        </span>
        <span className="link shrink-0 whitespace-nowrap">Choose lists</span>
      </Link>

      <div className="mt-8 max-w-xl">
        <BookSearch books={index} />
      </div>

      <section className="mt-12" aria-labelledby="guided-h">
        <h2 id="guided-h" className="text-headline">With a club guide</h2>
        <p className="mt-2 max-w-2xl text-fg-muted">Summary, kids notes and discussion questions. {guides.length.toLocaleString()} books so far; the most-listed are below.</p>
        <BookGrid className="mt-5">
          {guided.map((b) => (
            <BookTile key={b!.id} href={bookHref(b!)} cover={<Cover src={coverFor(b!)} title={b!.t} author={b!.a} className="w-full" />} title={b!.t} lines={[b!.a]} />
          ))}
        </BookGrid>
      </section>

      <section className="mt-12" aria-labelledby="top-h">
        <h2 id="top-h" className="text-headline">On the most lists</h2>
        <p className="mt-2 max-w-2xl text-fg-muted">The {top.length} books named by five or more lists.</p>
        <BookGrid className="mt-5">
          {top.map((b) => (
            <BookTile key={b.id} href={bookHref(b)} cover={<Cover src={coverFor(b)} title={b.t} author={b.a} className="w-full" />} title={b.t} lines={[`${b.l.length} lists`]} />
          ))}
        </BookGrid>
      </section>
    </div>
  );
}
