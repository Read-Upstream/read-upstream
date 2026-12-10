import { guard, json, preflight } from "@/lib/api";
import { serviceClient, loadLocal } from "@/lib/db";

export const dynamic = "force-dynamic";
export const OPTIONS = preflight;

/** Who approved this token, and what it may do. Never the member's email. */
export async function GET(req: Request) {
  const g = await guard(req, "member");
  if ("response" in g) return g.response;
  const id = g.grant!.person_id;
  const db = serviceClient();
  const name = db
    ? ((await db.from("people").select("name").eq("id", id).maybeSingle()).data as { name: string } | null)?.name
    : (await loadLocal()).people?.find((p) => p.id === id)?.name;
  return json({ member: { id, name: name ?? null }, scopes: g.grant!.scopes }, 200, g.headers);
}
