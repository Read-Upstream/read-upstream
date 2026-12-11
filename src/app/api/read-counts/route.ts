import { readCounts } from "@/lib/read-counts";

export const dynamic = "force-dynamic";

/** How many times each book has been read here, for the badges on covers. Cached at the edge for five minutes. */
export async function GET() {
  const counts = await readCounts().catch((e) => {
    console.error("read-counts", e);
    return {};
  });
  return Response.json(counts, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600" } });
}
