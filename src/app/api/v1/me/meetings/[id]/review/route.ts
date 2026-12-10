import { apiError, guard, json, preflight } from "@/lib/api";
import { apiReview } from "@/lib/api-data";

export const dynamic = "force-dynamic";
export const OPTIONS = preflight;

export async function POST(req: Request, { params }: RouteContext<"/api/v1/me/meetings/[id]/review">) {
  const g = await guard(req, "reading:write");
  if ("response" in g) return g.response;
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return apiError(400, "invalid_request", "Send a JSON body.", g.headers);
  const r = await apiReview(g.grant!, (await params).id, body);
  return r.ok ? json(r.body, 200, g.headers) : apiError(r.status, r.error, r.message, g.headers);
}
