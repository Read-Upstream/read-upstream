import { Breadcrumbs } from "@/components/Breadcrumbs";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { bookBySlug, bookHref, readWithKids } from "@/lib/books";
import { analysisFor } from "@/lib/book-page";
import { PrintButton } from "@/components/PrintButton";

/** P11: a printable words-to-know sheet for kids, from the text analysis. */
export async function generateMetadata({ params }: PageProps<"/books/[slug]/vocabulary">): Promise<Metadata> {
  const { slug } = await params;
  const b = bookBySlug(slug);
  return b ? { title: `Words to know: ${b.t}`, robots: { index: false } } : {};
}

export default async function VocabularySheet({ params }: PageProps<"/books/[slug]/vocabulary">) {
  const { slug } = await params;
  const b = bookBySlug(slug);
  const an = b ? analysisFor(b.slug) : null;
  if (!b || !an || !readWithKids(b)) notFound();
  const words = [...an.vocabulary.words_to_know].slice(0, 24).sort((x, y) => x.w.localeCompare(y.w));
  return (
    <div className="page py-10 print:max-w-none print:p-0">
      <Breadcrumbs items={[{ label: "Books", href: "/books" }, { label: b.t, href: bookHref(b) }, { label: "Words to know" }]} className="print:hidden" />
      <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="serif text-title print:text-headline">Words to know</h1>
          <p className="mt-1 text-lg">{b.t} · {b.a}</p>
        </div>
        <PrintButton label="Print this sheet" />
      </div>
      <p className="mt-3 text-fg-muted print:text-sm">
        Less common words that come up several times in the book. Look each one up together, or write what you think it means from the story.
        Name: ______________________
      </p>
      <table className="mt-6 w-full border-collapse text-left">
        <thead>
          <tr className="border-b-2 border-line-strong">
            <th className="w-40 py-2 pr-3 font-semibold">Word</th>
            <th className="w-20 py-2 pr-3 text-right font-semibold">Times</th>
            <th className="py-2 font-semibold">What it means</th>
          </tr>
        </thead>
        <tbody>
          {words.map((w) => (
            <tr key={w.w} className="border-b border-line">
              <td className="serif py-3 pr-3 text-lg">{w.w}</td>
              <td className="py-3 pr-3 text-right tabular-nums text-fg-muted">{w.n}</td>
              <td className="py-3" />
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-6 text-xs text-fg-muted">
        From Read Upstream&rsquo;s analysis of {an.method === "word-counts" ? "HathiTrust’s word counts for the book" : `the public domain text (${an.source.name})`}. Free to copy and share, CC BY 4.0. readupstream.org{bookHref(b)}
      </p>
    </div>
  );
}
