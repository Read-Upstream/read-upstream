import { guard, preflight, revokeToken } from "@/lib/api";

export const dynamic = "force-dynamic";
export const OPTIONS = preflight;

/** An app ends its own access (RFC 7009 style: always 200). */
export async function POST(req: Request) {
  const g = await guard(req);
  if ("response" in g) return g.response;
  const type = req.headers.get("content-type") ?? "";
  const t = type.includes("application/json")
    ? String(((await req.json().catch(() => null)) as { token?: unknown } | null)?.token ?? "")
    : (new URLSearchParams(await req.text()).get("token") ?? "");
  const bearer = req.headers.get("authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1];
  for (const x of [t, bearer]) if (x) await revokeToken(x);
  return new Response(null, { status: 200, headers: { "Access-Control-Allow-Origin": "*" } });
}
