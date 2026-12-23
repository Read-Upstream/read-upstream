import { after } from "next/server";
import { appByClientId, apiError, guard, json, preflight, redeemCode, secretMatches } from "@/lib/api";
import { serviceClient, loadLocal } from "@/lib/db";
import { emit, syncAll } from "@/lib/connections";

export const dynamic = "force-dynamic";
export const OPTIONS = preflight;

async function body(req: Request): Promise<Record<string, string>> {
  const type = req.headers.get("content-type") ?? "";
  if (type.includes("application/json")) {
    const j = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    return Object.fromEntries(Object.entries(j ?? {}).map(([k, v]) => [k, String(v ?? "")]));
  }
  return Object.fromEntries(new URLSearchParams(await req.text()));
}

/** Trades an approval code for a member token (OAuth 2.0, PKCE required). */
export async function POST(req: Request) {
  const g = await guard(req);
  if ("response" in g) return g.response;
  const p = await body(req);
  if (p.grant_type !== "authorization_code") return apiError(400, "unsupported_grant_type", "Use grant_type=authorization_code.", g.headers);
  const app = await appByClientId(p.client_id ?? "");
  if (!app || app.disabled) return apiError(401, "invalid_client", "Unknown client_id.", g.headers);
  // Apps that can keep a secret send it; apps that can't (phones, browsers) rely on PKCE alone.
  if (p.client_secret && !secretMatches(app, p.client_secret)) return apiError(401, "invalid_client", "Wrong client_secret.", g.headers);
  const r = await redeemCode({ code: p.code ?? "", app, redirectUri: p.redirect_uri ?? "", verifier: p.code_verifier ?? "" });
  if (!r) return apiError(400, "invalid_grant", "The code is wrong, used, expired, or doesn't match redirect_uri or code_verifier.", g.headers);
  const db = serviceClient();
  const name = db
    ? ((await db.from("people").select("name").eq("id", r.grant.person_id).maybeSingle()).data as { name: string } | null)?.name
    : (await loadLocal()).people?.find((x) => x.id === r.grant.person_id)?.name;
  if (app.webhook_url) {
    await emit(r.grant.person_id, "connection.test", {}, { only: `api:${app.id}` });
    // Then what they have coming up, so the app starts with it.
    after(() => syncAll(r.grant.person_id).catch((e) => console.error("connections sync", e)));
  }
  return json(
    { access_token: r.token, token_type: "Bearer", scope: r.grant.scopes.join(" "), member: { id: r.grant.person_id, name: name ?? null } },
    200,
    g.headers,
  );
}
