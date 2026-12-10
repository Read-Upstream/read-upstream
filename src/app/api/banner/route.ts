import { currentBanner } from "@/lib/banner";

export const dynamic = "force-dynamic";

/** The site-wide session banner, cached briefly at the edge so pages stay fast. */
export async function GET() {
  const banner = await currentBanner().catch((e) => {
    console.error("banner", e);
    return null;
  });
  return Response.json(banner, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } });
}
