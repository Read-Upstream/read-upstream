import { apiError, guard, json, preflight } from "@/lib/api";
import { bookShape } from "@/lib/api-data";

export const dynamic = "force-dynamic";
export const OPTIONS = preflight;

export async function GET(req: Request, { params }: RouteContext<"/api/v1/books/[slug]">) {
  const g = await guard(req);
  if ("response" in g) return g.response;
  const book = bookShape((await params).slug);
  return book ? json({ book }, 200, g.headers) : apiError(404, "not_found", "No book with that slug.", g.headers);
}
