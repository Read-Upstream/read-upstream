import { apiError, guard, json, preflight } from "@/lib/api";
import { readAloudShape } from "@/lib/api-data";
import { isDay } from "@/lib/read-aloud-rules";
import { readAloudsOf } from "@/lib/read-alouds";

export const dynamic = "force-dynamic";
export const OPTIONS = preflight;

/** The entries this app sent, newest first. Never the member's own, or another app's. */
export async function GET(req: Request) {
  const g = await guard(req, "readalouds:write");
  if ("response" in g) return g.response;
  const q = new URL(req.url).searchParams;
  const from = q.get("from") || undefined;
  const to = q.get("to") || undefined;
  if ((from && !isDay(from)) || (to && !isDay(to))) return apiError(400, "invalid_request", "from and to must be real days, as YYYY-MM-DD.", g.headers);
  const rows = await readAloudsOf(g.grant!.person_id, { appId: g.grant!.app_id, from, to });
  return json({ read_alouds: rows.map(readAloudShape) }, 200, g.headers);
}
