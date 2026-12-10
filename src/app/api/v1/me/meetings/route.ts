import { guard, json, preflight } from "@/lib/api";
import { memberMeetings } from "@/lib/api-data";

export const dynamic = "force-dynamic";
export const OPTIONS = preflight;

export async function GET(req: Request) {
  const g = await guard(req, "reading:read");
  if ("response" in g) return g.response;
  const w = new URL(req.url).searchParams.get("when");
  const when = w === "past" || w === "all" ? w : "upcoming";
  return json({ when, meetings: await memberMeetings(g.grant!, when) }, 200, g.headers);
}
