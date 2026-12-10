import { guard, json, preflight } from "@/lib/api";
import { listedClubs } from "@/lib/api-data";

export const dynamic = "force-dynamic";
export const OPTIONS = preflight;

/** Clubs on the "What clubs are reading" page. */
export async function GET(req: Request) {
  const g = await guard(req);
  if ("response" in g) return g.response;
  return json({ clubs: await listedClubs() }, 200, g.headers);
}
