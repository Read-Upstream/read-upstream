import type { Metadata } from "next";
import { BookMapSvg } from "@/components/book/BookMap";
import { bookMap } from "@/lib/book-map";
import { LISTS } from "@/lib/books";
import { PageTitle } from "@/components/PageTitle";

export const metadata: Metadata = {
  title: "The map of books",
  description: "Every book on two or more of the best-book lists Read Upstream tracks, linked to the books it is most often listed with.",
};

export default function BookMapPage() {
  const g = bookMap();
  return (
    <div className="page py-10">
      <PageTitle
        crumbs={[{ label: "Books", href: "/books" }, { label: "Map" }]}
        title="The map of books"
        titleClassName="serif"
        lead={<>
          {g.nodes.length} books that appear on two or more of our {LISTS.length} lists. Each is joined to the books it is most often listed with,
          so neighborhoods form: the kids&rsquo; classics, the Great Books, the modern prize-winners. Bigger dots are on more lists.
        </>}
      >
        <p className="mt-1 text-fg-muted">Hover over a dot for its title. Select a dot or use the list below the map to open a book.</p>
      </PageTitle>
      <div className="mt-6"><BookMapSvg g={g} labelMin={7} /></div>
    </div>
  );
}
