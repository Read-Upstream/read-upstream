import Link from "next/link";
import type { Metadata } from "next";
import { shareMeta } from "@/lib/share";
import { after } from "next/server";
import { ListsClient, type ClubRow } from "./ListsClient";
import { BOOKS } from "@/lib/books";
import { factsFor, type Facts } from "@/lib/catalog-facts";
import { clubBookFacts, clubCatalog, refreshClubBookLookups } from "@/lib/club-books";

export const metadata: Metadata = shareMeta({
  path: "/lists",
  title: "Book lists",
  description: "Turn trusted best-book lists on and off, and filter by genre, era, country, length and more. Books rank by how many of your chosen lists include them.",
});

/** Served from cache, refreshed at most once a minute; the catalog only grows when clubs add books. */
export const revalidate = 60;

const FACTS: Record<number, Facts> = Object.fromEntries(BOOKS.map((b) => [b.id, factsFor(b)]));

export default async function ListsPage() {
  const club = await clubCatalog().catch(() => ({ listed: new Set<number>(), added: [], pending: [] }));
  if (club.pending.length) after(() => refreshClubBookLookups().catch((e) => console.error("book lookups", e)));
  const clubRows: ClubRow[] = club.added.map((c, i) => ({
    id: -1 - i,
    slug: c.slug,
    t: c.t,
    a: c.a,
    y: c.y,
    cover: c.cover,
    clubs: c.clubs,
    facts: clubBookFacts(c),
  }));
  return (
    <div className="page py-10">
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
        Every book a club here reads or proposes joins the catalog on its own, under &ldquo;Read Upstream clubs&rdquo;.
      </p>
      <p className="mt-2 max-w-2xl text-fg-muted">
        Want to read one book all the way through, together?{" "}
        <Link href="/read-a-thons" className="link">Try a read-a-thon</Link>.
      </p>
      <ListsClient facts={FACTS} clubListed={[...club.listed]} clubBooks={clubRows} />
    </div>
  );
}
