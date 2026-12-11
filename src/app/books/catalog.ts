import "server-only";
import { after } from "next/server";
import { BOOKS } from "@/lib/books";
import { factsFor, type Facts } from "@/lib/catalog-facts";
import { clubBookFacts, clubCatalog, refreshClubBookLookups } from "@/lib/club-books";
import type { CatalogProps, ClubRow } from "@/components/book/Catalog";

const FACTS: Record<number, Facts> = Object.fromEntries(BOOKS.map((b) => [b.id, factsFor(b)]));

/** What /books and /lists hand to the browser: every list book's facts, plus the books clubs here read or added. */
export async function catalogProps(): Promise<CatalogProps> {
  const club = await clubCatalog().catch(() => ({ listed: new Set<number>(), added: [], pending: [] }));
  if (club.pending.length) after(() => refreshClubBookLookups().catch((e) => console.error("book lookups", e)));
  const clubBooks: ClubRow[] = club.added.map((c, i) => ({
    id: -1 - i,
    slug: c.slug,
    t: c.t,
    a: c.a,
    y: c.y,
    cover: c.cover,
    clubs: c.clubs,
    facts: clubBookFacts(c),
  }));
  return { facts: FACTS, clubListed: [...club.listed], clubBooks };
}
