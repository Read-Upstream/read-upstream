import Link from "next/link";
import type { Metadata } from "next";
import { ListsClient } from "./ListsClient";

export const metadata: Metadata = {
  title: "Book lists",
  description: "Turn trusted best-book lists on and off. Books rank by how many of your chosen lists include them.",
};

export default function ListsPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-title">Book lists</h1>
      <p className="mt-3 max-w-2xl text-lg">
        Pick the lists you trust. Books rise by how many of your chosen lists include them, so the books that keep
        showing up across very different lists come first.
      </p>
      <p className="mt-2 max-w-2xl text-fg-muted">
        Tap a title for its page: length, difficulty, discussion questions and what other clubs thought.{" "}
        <Link href="/books" className="link">Browse all books</Link>.
      </p>
      <p className="mt-2 max-w-2xl text-fg-muted">
        Want to read one book all the way through, together?{" "}
        <Link href="/marathons" className="link">Try a read-aloud marathon</Link>.
      </p>
      <ListsClient />
    </div>
  );
}
