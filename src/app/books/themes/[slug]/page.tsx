import Link from "next/link";
import type { Metadata } from "next";
import { shareMeta } from "@/lib/share";
import { notFound } from "next/navigation";
import { BookGrid, BookTile } from "@/components/BookTile";
import { Cover } from "@/components/Cover";
import { bookHref, coverFor, yearLabel } from "@/lib/books";
import { shelfBySlug } from "@/lib/themes";

export async function generateMetadata({ params }: PageProps<"/books/themes/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const s = shelfBySlug(slug);
  return s
    ? shareMeta({ path: `/books/themes/${slug}`, title: `${s.name}: books for book clubs`, description: `${s.books.length} books on Read Upstream's lists about ${s.name.toLowerCase()}.` })
    : {};
}

export default async function ShelfPage({ params }: PageProps<"/books/themes/[slug]">) {
  const { slug } = await params;
  const s = shelfBySlug(slug);
  if (!s) notFound();
  return (
    <div className="page py-10">
      <p className="eyebrow"><Link href="/books" className="hover:underline">Books</Link> · <Link href="/books/themes" className="hover:underline">Themes</Link></p>
      <h1 className="mt-2 serif text-title">{s.name}</h1>
      <p className="mt-3 text-lg">{s.books.length} books on our lists, most-listed first.{s.kind === "genre" ? " Genre from Wikidata." : ""}</p>
      <BookGrid className="mt-8">
        {s.books.slice(0, 120).map((b) => (
          <BookTile
            key={b.id}
            href={bookHref(b)}
            cover={<Cover src={coverFor(b)} title={b.t} author={b.a} className="w-full" />}
            title={b.t}
            lines={[`${b.a} · ${yearLabel(b.y)}`, `${b.l.length} ${b.l.length === 1 ? "list" : "lists"}`]}
          />
        ))}
      </BookGrid>
    </div>
  );
}
