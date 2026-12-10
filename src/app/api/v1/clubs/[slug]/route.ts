import { apiError, guard, json, preflight } from "@/lib/api";
import { clubBySlug } from "@/lib/api-data";

export const dynamic = "force-dynamic";
export const OPTIONS = preflight;

/** One club's public page: details and its whole reading record. */
export async function GET(req: Request, { params }: RouteContext<"/api/v1/clubs/[slug]">) {
  const g = await guard(req);
  if ("response" in g) return g.response;
  const club = await clubBySlug((await params).slug);
  return club ? json({ club }, 200, g.headers) : apiError(404, "not_found", "No club with that slug.", g.headers);
}
