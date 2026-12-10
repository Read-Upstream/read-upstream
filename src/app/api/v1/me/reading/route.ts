import { guard, json, preflight } from "@/lib/api";
import { memberMeetings } from "@/lib/api-data";

export const dynamic = "force-dynamic";
export const OPTIONS = preflight;

/** Books the member finished, newest first. */
export async function GET(req: Request) {
  const g = await guard(req, "reading:read");
  if ("response" in g) return g.response;
  const rows = (await memberMeetings(g.grant!, "past")).filter((r) => r.finished === true);
  return json({ books: rows }, 200, g.headers);
}
