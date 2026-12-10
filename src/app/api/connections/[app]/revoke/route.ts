import { timingSafeEqual } from "crypto";
import { appConfig, connectionByToken, deleteConnection, getConnection, sign } from "@/lib/connections";

export const dynamic = "force-dynamic";

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/**
 * The connected app ends a link from its side: either with the link token as a
 * Bearer, or with a body signed by the client secret naming the member.
 */
export async function POST(req: Request, { params }: { params: Promise<{ app: string }> }) {
  const { app: appId } = await params;
  const app = appConfig();
  if (!app || app.id !== appId) return new Response("Not found", { status: 404 });
  const body = await req.text();

  const token = req.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1]?.trim();
  if (token) {
    const conn = await connectionByToken(app.id, token);
    if (conn) await deleteConnection(conn.person_id, app.id);
    return new Response(null, { status: 204 });
  }

  const ts = Number(req.headers.get("x-readupstream-timestamp"));
  const sig = req.headers.get("x-readupstream-signature") ?? "";
  if (!Number.isFinite(ts) || Math.abs(Date.now() / 1000 - ts) > 300 || !same(sig, sign(app, body, ts).sig))
    return new Response("Unauthorized", { status: 401 });
  let memberId: unknown = null;
  try {
    const j = JSON.parse(body) as { type?: string; member?: { id?: unknown } };
    if (j.type === "connection.revoked") memberId = j.member?.id;
  } catch {}
  if (typeof memberId !== "string" || !/^[0-9a-f-]{36}$/i.test(memberId)) return new Response("Bad request", { status: 400 });
  if (await getConnection(memberId, app.id)) await deleteConnection(memberId, app.id);
  return new Response(null, { status: 204 });
}
