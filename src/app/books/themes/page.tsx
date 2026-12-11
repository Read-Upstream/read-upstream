import Link from "next/link";
import type { Metadata } from "next";
import { allShelves } from "@/lib/themes";
import { Breadcrumbs } from "@/components/Breadcrumbs";

export const metadata: Metadata = {
  title: "Books by theme and genre",
  description: "Browse the books on Read Upstream's lists by theme and genre, for book clubs choosing what to read next.",
};

export default function ThemesPage() {
  const shelves = allShelves();
  return (
    <div className="page py-10">
      <Breadcrumbs items={[{ label: "Books", href: "/books" }, { label: "Themes" }]} />
      <h1 className="mt-2 serif text-title">Books by theme and genre</h1>
      <p className="mt-3 max-w-2xl text-lg">Themes from our club guides, and genres from Wikidata. A shelf appears once three books share it.</p>
      <ul className="mt-8 flex flex-wrap gap-2">
        {shelves.map((s) => (
          <li key={s.slug}>
            <Link href={`/books/themes/${s.slug}`} className="chip">
              {s.name} <span className="text-fg-muted">{s.books.length}</span>
            </Link>
          </li>
        ))}
      </ul>
      {shelves.length === 0 && <p className="mt-6 text-fg-muted">Shelves fill in as books get guides and Wikidata facts.</p>}
    </div>
  );
}
