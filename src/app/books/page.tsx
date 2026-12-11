import Link from "next/link";
import type { Metadata } from "next";
import { shareMeta } from "@/lib/share";
import { allGuides } from "@/data/book-guides";
import { BOOKS, LISTS } from "@/lib/books";
import { BookFinder } from "./BookFinder";
import { BooksNav } from "@/components/SubNav";
import { catalogProps } from "./catalog";

/** Served from cache, refreshed at most once a minute. */
export const revalidate = 60;

export const metadata: Metadata = shareMeta({
  path: "/books",
  title: "Books for book clubs",
  description: "Search every book on the best-book lists and filter by genre, era, country, length and more. Each has a page: how many lists name it, how long and hard it is, discussion questions and what other clubs thought.",
});

export default async function BooksPage() {
  const catalog = await catalogProps();
  const guided = allGuides().map((g) => g.slug);
  return (
    <>
      <BooksNav />
      <div className="page py-10">
        <h1 className="text-title">Books for book clubs</h1>
        <p className="mt-3 max-w-2xl text-lg">
          Search and filter the {BOOKS.length.toLocaleString()} books on the {LISTS.length} lists we track, plus{" "}
          {catalog.clubBooks.length.toLocaleString()} more that clubs here added. Each has a page: who recommends it, how long and how
          hard it is, questions for your meeting, and what other clubs thought.
        </p>
        <p className="mt-2 max-w-2xl text-fg-muted">
          Books come first when more lists name them. To choose which lists count, go to{" "}
          <Link href="/lists" className="link">Lists</Link>.
        </p>
        <BookFinder {...catalog} guided={guided} />
      </div>
    </>
  );
}
