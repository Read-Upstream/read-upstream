import "server-only";
import { createHash, randomBytes, randomUUID, timingSafeEqual } from "crypto";
import { headers } from "next/headers";
import { loadLocal, mutate, serviceClient } from "./db";
import { isScope, serverOpen, serverSeal, siteUrl, type Scope } from "./connections";

/**
 * Read Upstream's developer platform (docs/api.md). Apps register themselves; a
 * member approves an app on Read Upstream (OAuth 2.0 code + PKCE); the app calls
 * /api/v1 with the member's token and gets webhooks. Tokens and codes are stored
 * only as SHA-256 hashes; app secrets are sealed so they can sign webhooks.
 */

export type ApiApp = {
  id: string;
  client_id: string;
  secret_enc: string;
  owner_id: string;
  name: string;
  homepage: string | null;
  description: string | null;
  redirect_uris: string[];
  webhook_url: string | null;
  disabled: boolean;
  created_at: string;
};
export type Grant = {
  id: string;
  app_id: string;
  person_id: string;
  scopes: string[];
  token_hash: string;
  clubs_off: string[];
  delivering_until: string | null;
  created_at: string;
  last_used_at: string | null;
  revoked_at: string | null;
};

const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const token = (prefix: string, bytes = 32) => `${prefix}_${randomBytes(bytes).toString("base64url")}`;

function must<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

// ---------- Apps ----------

export const MAX_APPS_PER_OWNER = 10;

export function cleanUrl(v: unknown, { allowHttpLocal = true } = {}): string | null {
  const s = String(v ?? "").trim();
  if (!s || s.length > 300) return null;
  try {
    const u = new URL(s);
    const local = u.hostname === "localhost" || u.hostname === "127.0.0.1";
    if (u.protocol === "https:" || (allowHttpLocal && local && u.protocol === "http:")) return u.toString();
    // Native apps: a private-use scheme like com.example.app:/callback.
    if (/^[a-z][a-z0-9+.-]*\.[a-z0-9+.-]+:$/i.test(u.protocol) && !u.username && !u.password) return s;
  } catch {}
  return null;
}

/** Webhooks only to public https addresses. */
export function cleanWebhookUrl(v: unknown): string | null {
  const s = String(v ?? "").trim();
  if (!s) return null;
  try {
    const u = new URL(s);
    // Local development may point webhooks at a server on this machine.
    if (process.env.NODE_ENV !== "production" && u.protocol === "http:" && u.hostname === "localhost") return u.toString();
    if (u.protocol !== "https:" || u.username || u.password) return null;
    const h = u.hostname.toLowerCase();
    if (h === "localhost" || h.endsWith(".local") || h.endsWith(".internal") || /^[\d.]+$/.test(h) || h.includes(":")) return null;
    return s.length <= 300 ? u.toString() : null;
  } catch {
    return null;
  }
}

export async function appsOwnedBy(ownerId: string): Promise<ApiApp[]> {
  const db = serviceClient();
  if (db) return must(await db.from("api_apps").select("*").eq("owner_id", ownerId).order("created_at"));
  return ((await loadLocal()).api_apps ?? []).filter((a) => a.owner_id === ownerId);
}

export async function appById(id: string): Promise<ApiApp | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const db = serviceClient();
  if (db) return must(await db.from("api_apps").select("*").eq("id", id).maybeSingle());
  return (await loadLocal()).api_apps?.find((a) => a.id === id) ?? null;
}

export async function appByClientId(clientId: string): Promise<ApiApp | null> {
  if (!clientId || clientId.length > 80) return null;
  const db = serviceClient();
  if (db) return must(await db.from("api_apps").select("*").eq("client_id", clientId).maybeSingle());
  return (await loadLocal()).api_apps?.find((a) => a.client_id === clientId) ?? null;
}

export type AppInput = { name: string; homepage: string | null; description: string | null; redirect_uris: string[]; webhook_url: string | null };

/** Returns the new app and its secret, shown once. */
export async function createApp(ownerId: string, input: AppInput): Promise<{ app: ApiApp; secret: string }> {
  const secret = token("rus", 32);
  const app: ApiApp = {
    id: randomUUID(),
    client_id: token("ruc", 12),
    secret_enc: serverSeal(secret),
    owner_id: ownerId,
    disabled: false,
    created_at: new Date().toISOString(),
    ...input,
  };
  const db = serviceClient();
  if (db) must(await db.from("api_apps").insert(app));
  else
    await mutate((l) => {
      (l.api_apps ??= []).push(app);
    });
  return { app, secret };
}

export async function updateApp(id: string, patch: Partial<AppInput> & { secret_enc?: string }) {
  const db = serviceClient();
  if (db) {
    must(await db.from("api_apps").update(patch).eq("id", id));
    return;
  }
  await mutate((l) => {
    const a = l.api_apps?.find((x) => x.id === id);
    if (a) Object.assign(a, patch);
  });
}

export async function rotateSecret(id: string): Promise<string> {
  const secret = token("rus", 32);
  await updateApp(id, { secret_enc: serverSeal(secret) });
  return secret;
}

export async function deleteApp(id: string) {
  const db = serviceClient();
  if (db) {
    must(await db.from("connection_events").delete().eq("app", `api:${id}`));
    must(await db.from("api_apps").delete().eq("id", id));
    return;
  }
  await mutate((l) => {
    l.api_apps = (l.api_apps ?? []).filter((a) => a.id !== id);
    l.api_grants = (l.api_grants ?? []).filter((g) => g.app_id !== id);
    l.api_codes = (l.api_codes ?? []).filter((c) => c.app_id !== id);
    l.connection_events = (l.connection_events ?? []).filter((e) => e.app !== `api:${id}`);
    // What it added to members' read-aloud logs is theirs and stays.
    for (const r of l.read_alouds ?? []) if (r.app_id === id) r.app_id = null;
  });
}

export function secretMatches(app: ApiApp, secret: string) {
  const real = serverOpen(app.secret_enc);
  if (!real || !secret) return false;
  const a = Buffer.from(sha(real));
  const b = Buffer.from(sha(secret));
  return timingSafeEqual(a, b);
}

/** The app's secret, for signing a test webhook. */
export function appSecret(app: ApiApp) {
  return serverOpen(app.secret_enc);
}

// ---------- Scopes ----------

export function parseScopes(raw: string | null | undefined): Scope[] {
  const list = String(raw ?? "")
    .split(/[\s,]+/)
    .filter(Boolean);
  const out = Array.from(new Set(list.filter(isScope)));
  return out.length ? out : ["reading:read"];
}

// ---------- Codes ----------

export async function createCode(app: ApiApp, personId: string, scopes: Scope[], redirectUri: string, challenge: string): Promise<string> {
  const code = token("ruo", 24);
  const row = {
    code_hash: sha(code),
    app_id: app.id,
    person_id: personId,
    scopes,
    redirect_uri: redirectUri,
    code_challenge: challenge,
    expires_at: new Date(Date.now() + 10 * 60_000).toISOString(),
    used_at: null,
  };
  const db = serviceClient();
  if (db) must(await db.from("api_codes").insert(row));
  else
    await mutate((l) => {
      (l.api_codes ??= []).push(row);
    });
  return code;
}

/** Trades a code for a grant. One use, ten minutes, PKCE required. */
export async function redeemCode(input: {
  code: string;
  app: ApiApp;
  redirectUri: string;
  verifier: string;
}): Promise<{ token: string; grant: Grant } | null> {
  const hash = sha(input.code);
  const db = serviceClient();
  type CodeRow = NonNullable<Awaited<ReturnType<typeof loadLocal>>["api_codes"]>[number];
  let row: CodeRow | null;
  if (db) {
    // Mark used first, so a code can't be redeemed twice in parallel.
    const rows = must(
      await db.from("api_codes").update({ used_at: new Date().toISOString() }).eq("code_hash", hash).is("used_at", null).select("*"),
    ) as CodeRow[];
    row = rows[0] ?? null;
  } else {
    const r = await mutate((l) => {
      const c = l.api_codes?.find((x) => x.code_hash === hash && !x.used_at);
      if (!c) return "none";
      c.used_at = new Date().toISOString();
    });
    row = r === "none" ? null : ((await loadLocal()).api_codes?.find((x) => x.code_hash === hash) ?? null);
  }
  if (!row || row.app_id !== input.app.id || row.redirect_uri !== input.redirectUri || row.expires_at < new Date().toISOString()) return null;
  const challenge = createHash("sha256").update(input.verifier).digest("base64url");
  if (!input.verifier || challenge !== row.code_challenge) return null;

  // One live grant per member per app: approving again replaces the old one.
  await revokeGrants(row.person_id, input.app.id);
  const t = token("rut", 32);
  const grant: Grant = {
    id: randomUUID(),
    app_id: input.app.id,
    person_id: row.person_id,
    scopes: row.scopes,
    token_hash: sha(t),
    clubs_off: [],
    delivering_until: null,
    created_at: new Date().toISOString(),
    last_used_at: null,
    revoked_at: null,
  };
  if (db) must(await db.from("api_grants").insert(grant));
  else
    await mutate((l) => {
      (l.api_grants ??= []).push(grant);
    });
  return { token: t, grant };
}

// ---------- Grants ----------

export async function grantByToken(t: string): Promise<Grant | null> {
  if (!t.startsWith("rut_") || t.length > 100) return null;
  const hash = sha(t);
  const db = serviceClient();
  const g: Grant | null = db
    ? must(await db.from("api_grants").select("*").eq("token_hash", hash).is("revoked_at", null).maybeSingle())
    : ((await loadLocal()).api_grants?.find((x) => x.token_hash === hash && !x.revoked_at) ?? null);
  if (!g) return null;
  const app = await appById(g.app_id);
  if (!app || app.disabled) return null;
  // Note last use at most once an hour.
  if (!g.last_used_at || Date.now() - Date.parse(g.last_used_at) > 3600_000) {
    const now = new Date().toISOString();
    if (db) await db.from("api_grants").update({ last_used_at: now }).eq("id", g.id);
    else
      await mutate((l) => {
        const x = l.api_grants?.find((y) => y.id === g.id);
        if (x) x.last_used_at = now;
      });
  }
  return g;
}

export async function grantsOf(personId: string): Promise<(Grant & { app: ApiApp })[]> {
  const db = serviceClient();
  const grants: Grant[] = db
    ? must(await db.from("api_grants").select("*").eq("person_id", personId).is("revoked_at", null).order("created_at"))
    : ((await loadLocal()).api_grants ?? []).filter((g) => g.person_id === personId && !g.revoked_at);
  const out: (Grant & { app: ApiApp })[] = [];
  for (const g of grants) {
    const app = await appById(g.app_id);
    if (app) out.push({ ...g, app });
  }
  return out;
}

export async function revokeGrants(personId: string, appId: string) {
  const now = new Date().toISOString();
  const db = serviceClient();
  if (db) {
    must(await db.from("api_grants").update({ revoked_at: now }).eq("person_id", personId).eq("app_id", appId).is("revoked_at", null));
    must(await db.from("connection_events").delete().eq("person_id", personId).eq("app", `api:${appId}`).eq("status", "pending"));
    return;
  }
  await mutate((l) => {
    for (const g of l.api_grants ?? []) if (g.person_id === personId && g.app_id === appId && !g.revoked_at) g.revoked_at = now;
    l.connection_events = (l.connection_events ?? []).filter((e) => !(e.person_id === personId && e.app === `api:${appId}` && e.status === "pending"));
  });
}

export async function revokeToken(t: string): Promise<void> {
  const g = await grantByToken(t);
  if (g) await revokeGrants(g.person_id, g.app_id);
}

export async function setGrantClubs(grantId: string, clubsOff: string[]) {
  const db = serviceClient();
  if (db) {
    must(await db.from("api_grants").update({ clubs_off: clubsOff }).eq("id", grantId));
    return;
  }
  await mutate((l) => {
    const g = l.api_grants?.find((x) => x.id === grantId);
    if (g) g.clubs_off = clubsOff;
  });
}

// ---------- Rate limits ----------

export const LIMIT_TOKEN = 60; // per minute, per member token
export const LIMIT_IP = 30; // per minute, per visitor without a token

const memoryHits = new Map<string, number>();

/** Counts a request; returns how many are left this minute, or -1 when over. */
export async function hit(key: string, limit: number): Promise<{ ok: boolean; remaining: number; reset: number }> {
  const minute = Math.floor(Date.now() / 60_000);
  const reset = (minute + 1) * 60;
  const db = serviceClient();
  let n: number;
  if (db) {
    const { data, error } = await db.rpc("api_hit", { k: key });
    n = error ? 0 : Number(data); // never lock people out because counting failed
  } else {
    const k = `${key}@${minute}`;
    n = (memoryHits.get(k) ?? 0) + 1;
    memoryHits.set(k, n);
    if (memoryHits.size > 5000) memoryHits.clear();
  }
  return { ok: n <= limit, remaining: Math.max(0, limit - n), reset };
}

export async function clientIp(): Promise<string> {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "unknown").trim();
}

// ---------- Responses ----------

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Authorization, Content-Type",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Expose-Headers": "X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Reset, Retry-After",
};

export function json(body: unknown, status = 200, extra: Record<string, string> = {}) {
  return new Response(JSON.stringify(body, null, 2), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...CORS, ...extra },
  });
}

export function apiError(status: number, error: string, message: string, extra: Record<string, string> = {}) {
  return json({ error, message }, status, extra);
}

export function preflight() {
  return new Response(null, { status: 204, headers: { ...CORS, "Access-Control-Max-Age": "86400" } });
}

type Guarded = { grant: Grant | null; headers: Record<string, string> } | { response: Response };

/**
 * Rate limits every request (per token, or per IP without one) and, when a scope is
 * named, requires a member token with that scope.
 */
export async function guard(req: Request, need?: Scope | "member"): Promise<Guarded> {
  const auth = req.headers.get("authorization");
  const t = auth?.match(/^Bearer\s+(\S+)$/i)?.[1] ?? null;
  const grant = t ? await grantByToken(t) : null;
  if (t && !grant) return { response: apiError(401, "invalid_token", "This token isn't valid any more. Ask the member to connect again.", { "WWW-Authenticate": 'Bearer error="invalid_token"' }) };
  const limit = grant ? LIMIT_TOKEN : LIMIT_IP;
  const h = await hit(grant ? `t:${grant.id}` : `ip:${sha(await clientIp()).slice(0, 32)}`, limit);
  const rl = { "X-RateLimit-Limit": String(limit), "X-RateLimit-Remaining": String(h.remaining), "X-RateLimit-Reset": String(h.reset) };
  if (!h.ok)
    return { response: apiError(429, "rate_limited", `Up to ${limit} requests a minute. Try again shortly.`, { ...rl, "Retry-After": String(Math.max(1, h.reset - Math.floor(Date.now() / 1000))) }) };
  if (need) {
    if (!grant) return { response: apiError(401, "unauthorized", "This needs a member's token. See /developers.", { ...rl, "WWW-Authenticate": "Bearer" }) };
    if (need !== "member" && !grant.scopes.includes(need))
      return { response: apiError(403, "insufficient_scope", `This needs the ${need} scope.`, { ...rl, "WWW-Authenticate": `Bearer error="insufficient_scope", scope="${need}"` }) };
  }
  return { grant, headers: rl };
}

export function apiBase() {
  return `${siteUrl()}/api/v1`;
}
