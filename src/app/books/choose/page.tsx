import Link from "next/link";
import type { Metadata } from "next";
import { BOOKS, bookBySlug, type Book } from "@/lib/books";
import { CompareTable } from "@/components/book/Compare";
import { Picker } from "./Picker";
import { StartForm } from "./StartForm";
import { Breadcrumbs } from "@/components/Breadcrumbs";

export const metadata: Metadata = {
  title: "Help us choose: compare books and vote",
  description: "Put two to four books side by side and send your book club a link to vote. Free, no sign-up.",
};

export default async function ChoosePage({ searchParams }: PageProps<"/books/choose">) {
  const sp = await searchParams;
  const raw = typeof sp.b === "string" ? sp.b.split(",") : [];
  const books = [...new Set(raw)].map((s) => bookBySlug(s)).filter((b): b is Book => !!b).slice(0, 4);
  const slugs = books.map((b) => b.slug);
  const index = BOOKS.map((b) => ({ slug: b.slug, t: b.t, a: b.a, n: b.l.length }));
  const without = (s: string) => `/books/choose?b=${slugs.filter((x) => x !== s).join(",")}`;
  return (
    <div className="page py-10">
      <Breadcrumbs items={[{ label: "Books", href: "/books" }, { label: "Help us choose" }]} />
      <h1 className="mt-2 serif text-title">Help us choose</h1>
      <p className="mt-3 max-w-2xl text-lg">Put two to four candidate books side by side, then send your club one link to vote.</p>

      {books.length > 0 && (
        <div className="mt-8">
          <CompareTable books={books} actions={(b) => <Link href={without(b.slug)} className="btn-quiet btn-sm" scroll={false}>Remove</Link>} />
        </div>
      )}

      <div className="mt-8 grid gap-8 md:grid-cols-2">
        {books.length < 4 ? <Picker books={index} current={slugs} /> : <p className="text-fg-muted">Four books is the most a vote can hold.</p>}
        {books.length >= 2 ? <StartForm slugs={slugs} /> : <p className="text-fg-muted md:pt-7">Add {2 - books.length} more {books.length === 1 ? "book" : "books"} to make a vote.</p>}
      </div>
    </div>
  );
}
