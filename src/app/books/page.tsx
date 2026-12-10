import Link from "next/link";
import type { Metadata } from "next";
import { Cover } from "@/components/Cover";
import { allGuides } from "@/data/book-guides";
import { BOOKS, bookBySlug, bookHref, coverFor, LISTS } from "@/lib/books";
import { BookSearch } from "./BookSearch";
import { clubCatalog } from "@/lib/club-books";

/** Served from cache, refreshed at most once a minute. */
export const revalidate = 60;

export const metadata: Metadata = {
  title: "Books for book clubs",
  description: "A page for every book on the best-book lists: how many lists name it, how long and hard it is, discussion questions and what other clubs thought.",
};

export default async function BooksPage() {
  const club = await clubCatalog().catch(() => ({ added: [] as Awaited<ReturnType<typeof clubCatalog>>["added"] }));
  const guides = allGuides();
  const guided = guides.map((g) => bookBySlug(g.slug)).filter((b) => !!b).sort((a, b) => b!.l.length - a!.l.length).slice(0, 12);
  const top = [...BOOKS].filter((b) => b.l.length >= 5).sort((a, b) => b.l.length - a.l.length || a.t.localeCompare(b.t));
  const index = [...BOOKS.map((b) => ({ slug: b.slug, t: b.t, a: b.a, n: b.l.length })), ...club.added.map((c) => ({ slug: c.slug, t: c.t, a: c.a, n: 0 }))];
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-title">Books for book clubs</h1>
      <p className="mt-3 max-w-2xl text-lg">
        A page for each of the {BOOKS.length.toLocaleString()} books on the {LISTS.length} lists we track: who recommends it, how long and
        how hard it is, questions for your meeting, and what other clubs thought. Plus {club.added.length.toLocaleString()} more that clubs
        here added themselves.
      </p>

      <div className="mt-8 max-w-xl">
        <BookSearch books={index} />
      </div>

      <section className="mt-12" aria-labelledby="guided-h">
        <h2 id="guided-h" className="text-headline">With a club guide</h2>
        <p className="mt-2 max-w-2xl text-fg-muted">Summary, kids notes and discussion questions, drafted with AI. {guides.length.toLocaleString()} books so far; the most-listed are below.</p>
        <ul className="mt-5 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-6">
          {guided.map((b) => (
            <li key={b!.id}>
              <Link href={bookHref(b!)} className="group block">
                <Cover src={coverFor(b!)} title={b!.t} author={b!.a} className="w-full text-[9px]" />
                <span className="mt-2 block text-sm font-semibold group-hover:underline">{b!.t}</span>
                <span className="block text-xs text-fg-muted">{b!.a}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12" aria-labelledby="top-h">
        <h2 id="top-h" className="text-headline">On the most lists</h2>
        <p className="mt-2 max-w-2xl text-fg-muted">The {top.length} books named by five or more lists.</p>
        <ul className="mt-5 grid grid-cols-3 gap-5 sm:grid-cols-4 lg:grid-cols-8">
          {top.map((b) => (
            <li key={b.id}>
              <Link href={bookHref(b)} className="group block">
                <Cover src={coverFor(b)} title={b.t} author={b.a} className="w-full text-[8px]" />
                <span className="mt-2 block text-xs font-semibold group-hover:underline">{b.t}</span>
                <span className="block text-xs text-fg-muted">{b.l.length} lists</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
