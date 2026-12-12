import type { Metadata } from "next";
import { shareMeta } from "@/lib/share";
import { BookFinder } from "./BookFinder";
import { catalogProps } from "./catalog";
import { PageTitle } from "@/components/PageTitle";

/** Served from cache, refreshed at most once a minute. */
export const revalidate = 60;

export const metadata: Metadata = shareMeta({
  path: "/books",
  title: "Books for book clubs",
  description: "Browse every book on the best-book lists by genre, or search and filter by era, country, length and more. Each has a page: how many lists name it, how long and hard it is, discussion questions and what other clubs thought.",
});

export default async function BooksPage() {
  const catalog = await catalogProps();
  return (
    <div className="page py-10">
      <PageTitle title="Books for book clubs" />
      <BookFinder {...catalog} />
    </div>
  );
}
