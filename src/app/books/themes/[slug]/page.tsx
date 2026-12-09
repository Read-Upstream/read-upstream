import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Cover } from "@/components/Cover";
import { bookHref, coverFor, yearLabel } from "@/lib/books";
import { shelfBySlug } from "@/lib/themes";

export async function generateMetadata({ params }: PageProps<"/books/themes/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const s = shelfBySlug(slug);
  return s ? { title: `${s.name}: books for book clubs`, description: `${s.books.length} books on Read Upstream's lists about ${s.name.toLowerCase()}.` } : {};
}

export default async function ShelfPage({ params }: PageProps<"/books/themes/[slug]">) {
  const { slug } = await params;
  const s = shelfBySlug(slug);
  if (!s) notFound();
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <p className="eyebrow"><Link href="/books" className="hover:underline">Books</Link> · <Link href="/books/themes" className="hover:underline">Themes</Link></p>
      <h1 className="mt-2 serif text-title">{s.name}</h1>
      <p className="mt-3 text-lg">{s.books.length} books on our lists, most-listed first.{s.kind === "genre" ? " Genre from Wikidata." : ""}</p>
      <ul className="mt-8 grid grid-cols-2 gap-5 sm:grid-cols-4 lg:grid-cols-6">
        {s.books.slice(0, 120).map((b) => (
          <li key={b.id}>
            <Link href={bookHref(b)} className="group block">
              <Cover src={coverFor(b)} title={b.t} author={b.a} className="w-full text-[9px]" />
              <span className="mt-2 block text-sm font-semibold group-hover:underline">{b.t}</span>
              <span className="block text-xs text-fg-muted">{b.a} · {yearLabel(b.y)}</span>
              <span className="block text-xs text-fg-muted">{b.l.length} {b.l.length === 1 ? "list" : "lists"}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
