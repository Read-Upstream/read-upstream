import { searchBeyondCatalog } from "@/lib/book-search-remote";

export const dynamic = "force-dynamic";

/**
 * Books beyond the catalog for the book picker, from Open Library and Google Books. Only public book facts go in or
 * out, so it needs no sign-in; answers are cached a day per query, here and at the edge.
 */
export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") ?? "").slice(0, 100);
  const books = await searchBeyondCatalog(q);
  return Response.json(
    { books },
    { headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400" } },
  );
}
