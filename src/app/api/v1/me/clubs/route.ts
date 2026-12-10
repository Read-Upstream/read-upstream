import { guard, json, preflight } from "@/lib/api";
import { memberClubs } from "@/lib/api-data";

export const dynamic = "force-dynamic";
export const OPTIONS = preflight;

export async function GET(req: Request) {
  const g = await guard(req, "reading:read");
  if ("response" in g) return g.response;
  return json({ clubs: await memberClubs(g.grant!.person_id) }, 200, g.headers);
}
