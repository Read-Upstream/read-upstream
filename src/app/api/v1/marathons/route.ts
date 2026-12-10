import { guard, json, preflight } from "@/lib/api";
import { publicMarathons } from "@/lib/api-data";

export const dynamic = "force-dynamic";
export const OPTIONS = preflight;

export async function GET(req: Request) {
  const g = await guard(req);
  if ("response" in g) return g.response;
  return json({ marathons: publicMarathons() }, 200, g.headers);
}
