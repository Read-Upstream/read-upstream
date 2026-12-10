import { guard, json, preflight } from "@/lib/api";
import { searchBooks } from "@/lib/api-data";

export const dynamic = "force-dynamic";
export const OPTIONS = preflight;

/** The book catalog: search by title or author, filter by list. */
export async function GET(req: Request) {
  const g = await guard(req);
  if ("response" in g) return g.response;
  const u = new URL(req.url);
  const limit = Math.max(1, Math.min(100, Number(u.searchParams.get("limit")) || 25));
  const offset = Math.max(0, Number(u.searchParams.get("offset")) || 0);
  const q = (u.searchParams.get("q") ?? "").slice(0, 100).trim();
  const r = searchBooks(q, u.searchParams.get("list"), limit, offset);
  return json({ ...r, limit, offset }, 200, g.headers);
}
