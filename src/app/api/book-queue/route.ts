import { bookQueue } from "@/lib/book-queue";

export const dynamic = "force-dynamic";

/** The book page queue as JSON, for the book-queue GitHub Action (ops/BOOK_PAGE_CHECKLIST.md). */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const limit = Math.max(1, Math.min(2000, Number(u.searchParams.get("limit")) || 200));
  const q = await bookQueue();
  return Response.json(
    { ...q, total: { clubs: q.clubs.length, catalog: q.catalog.length }, catalog: q.catalog.slice(0, limit) },
    { headers: { "Cache-Control": "public, s-maxage=3600" } },
  );
}
