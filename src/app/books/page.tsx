import type { Metadata } from "next";
import { shareMeta } from "@/lib/share";
import { allGuides } from "@/data/book-guides";
import { BookGrid, BookTile } from "@/components/BookTile";
import { Cover } from "@/components/Cover";
import { BOOKS, bookBySlug, bookHref, coverFor } from "@/lib/books";
import { BookFinder } from "./BookFinder";
import { catalogProps } from "./catalog";
import { PageTitle } from "@/components/PageTitle";

/** Served from cache, refreshed at most once a minute. */
export const revalidate = 60;

export const metadata: Metadata = shareMeta({
  path: "/books",
  title: "Books for book clubs",
  description: "Search every book on the best-book lists and filter by genre, era, country, length and more. Each has a page: how many lists name it, how long and hard it is, discussion questions and what other clubs thought.",
});

export default async function BooksPage() {
  const catalog = await catalogProps();
  const guides = allGuides();
  const guided = guides.map((b) => bookBySlug(b.slug)).filter((b) => !!b).sort((a, b) => b!.l.length - a!.l.length).slice(0, 12);
  const top = [...BOOKS].filter((b) => b.l.length >= 5).sort((a, b) => b.l.length - a.l.length || a.t.localeCompare(b.t));
  return (
    <>
      <div className="page py-10">
        <PageTitle title="Books for book clubs" />
        <BookFinder {...catalog} guided={guides.map((g) => g.slug)}>
          <section className="mt-10" aria-labelledby="guided-h">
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
        </BookFinder>
      </div>
    </>
  );
}
