import Link from "next/link";
import type { Metadata } from "next";
import { shareMeta } from "@/lib/share";
import { ListsClient } from "./ListsClient";
import { BooksNav } from "@/components/SubNav";
import { catalogProps } from "../books/catalog";

export const metadata: Metadata = shareMeta({
  path: "/lists",
  title: "Book lists",
  description: "Turn trusted best-book lists on and off. Books rank by how many of your chosen lists include them.",
});

/** Served from cache, refreshed at most once a minute; the catalog only grows when clubs add books. */
export const revalidate = 60;

export default async function ListsPage() {
  const catalog = await catalogProps();
  return (
    <>
      <BooksNav />
      <div className="page py-10">
        <h1 className="text-title">Book lists</h1>
        <p className="mt-3 max-w-2xl text-lg">
          Pick the lists you trust. Books rise by how many of your chosen lists include them, so the books that keep
          showing up across very different lists come first.
        </p>
        <p className="mt-2 max-w-2xl text-fg-muted">
          Tap a title for its page: length, difficulty, discussion questions and what other clubs thought. To search
          for a book or filter by genre, era, length and more, go to <Link href="/books" className="link">Books</Link>.
        </p>
        <p className="mt-2 max-w-2xl text-fg-muted">
          Every book a club here reads or proposes joins the catalog on its own, under &ldquo;Read Upstream clubs&rdquo;.
        </p>
        <p className="mt-2 max-w-2xl text-fg-muted">
          Want to read one book all the way through, together?{" "}
          <Link href="/read-a-thons" className="link">Try a read-a-thon</Link>.
        </p>
        <ListsClient {...catalog} />
      </div>
    </>
  );
}
