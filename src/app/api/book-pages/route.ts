import { bookPages } from "@/lib/book-search-remote";

export const dynamic = "force-dynamic";

/** About how many pages a book has, for sizing a read-a-thon. Public book facts only; cached a day. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const title = (q.get("title") ?? "").trim().slice(0, 200);
  const author = (q.get("author") ?? "").trim().slice(0, 100);
  const pages = title ? await bookPages(title, author) : null;
  return Response.json(
    { pages },
    { headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400" } },
  );
}
