import Link from "next/link";
import type { Metadata } from "next";
import { BookMapSvg } from "@/components/book/BookMap";
import { bookMap } from "@/lib/book-map";
import { LISTS } from "@/lib/books";

export const metadata: Metadata = {
  title: "The map of books",
  description: "Every book on two or more of the best-book lists Read Upstream tracks, linked to the books it is most often listed with.",
};

export default function BookMapPage() {
  const g = bookMap();
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <p className="eyebrow"><Link href="/books" className="hover:underline">Books</Link> · Map</p>
      <h1 className="mt-2 serif text-title">The map of books</h1>
      <p className="mt-3 max-w-2xl text-lg">
        {g.nodes.length} books that appear on two or more of our {LISTS.length} lists. Each is joined to the books it is most often listed with,
        so neighborhoods form: the kids&rsquo; classics, the Great Books, the modern prize-winners. Bigger dots are on more lists.
      </p>
      <p className="mt-1 text-fg-muted">Hover a dot for its title; click to open its page.</p>
      <div className="mt-6"><BookMapSvg g={g} labelMin={7} /></div>
    </div>
  );
}
