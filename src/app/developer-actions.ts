"use server";

import {
  MAX_APPS_PER_OWNER,
  appById,
  appSecret,
  appsOwnedBy,
  cleanUrl,
  cleanWebhookUrl,
  createApp,
  deleteApp,
  revokeGrants,
  rotateSecret,
  updateApp,
  type AppInput,
} from "@/lib/api";
import { currentPerson } from "@/lib/members";
import { signWith } from "@/lib/connections";

export type AppFormState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "ok"; appId: string; clientId?: string; secret?: string; message: string };

const clean = (v: unknown, n: number) => String(v ?? "").trim().replace(/\s+/g, " ").slice(0, n);

function readForm(form: FormData): AppInput | string {
  const name = clean(form.get("name"), 60);
  if (name.length < 2) return "Give your app a name.";
  const homepage = String(form.get("homepage") ?? "").trim();
  const home = homepage ? cleanUrl(homepage, { allowHttpLocal: false }) : null;
  if (homepage && !home) return "The website needs to start with https://.";
  const uris = String(form.get("redirect_uris") ?? "")
    .split(/\s+/)
    .filter(Boolean);
  const redirect_uris = uris.map((u) => cleanUrl(u));
  if (!uris.length) return "Add at least one redirect URI.";
  if (uris.length > 5) return "Up to 5 redirect URIs.";
  if (redirect_uris.some((u) => !u)) return "Redirect URIs must be https://, http://localhost, or an app scheme like com.example.app:/callback.";
  const hook = String(form.get("webhook_url") ?? "").trim();
  const webhook_url = hook ? cleanWebhookUrl(hook) : null;
  if (hook && !webhook_url) return "The webhook URL must be a public https:// address.";
  return { name, homepage: home, description: clean(form.get("description"), 300) || null, redirect_uris: redirect_uris as string[], webhook_url };
}

async function mine(id: string) {
  const me = await currentPerson();
  const app = me ? await appById(id) : null;
  return me && app && app.owner_id === me.id ? { me, app } : null;
}

export async function registerApp(_prev: AppFormState, form: FormData): Promise<AppFormState> {
  const me = await currentPerson();
  if (!me) return { status: "error", message: "Please sign in first." };
  if ((await appsOwnedBy(me.id)).length >= MAX_APPS_PER_OWNER) return { status: "error", message: `Up to ${MAX_APPS_PER_OWNER} apps per account.` };
  const input = readForm(form);
  if (typeof input === "string") return { status: "error", message: input };
  const { app, secret } = await createApp(me.id, input);
  return { status: "ok", appId: app.id, clientId: app.client_id, secret, message: "Registered. Copy the secret now: it's shown only once." };
}

export async function saveApp(id: string, _prev: AppFormState, form: FormData): Promise<AppFormState> {
  const x = await mine(id);
  if (!x) return { status: "error", message: "That app isn't yours." };
  const input = readForm(form);
  if (typeof input === "string") return { status: "error", message: input };
  await updateApp(id, input);
  return { status: "ok", appId: id, message: "Saved." };
}

export async function newSecret(id: string): Promise<{ ok: true; secret: string } | { ok: false }> {
  const x = await mine(id);
  if (!x) return { ok: false };
  return { ok: true, secret: await rotateSecret(id) };
}

export async function removeApp(id: string): Promise<{ ok: boolean }> {
  const x = await mine(id);
  if (!x) return { ok: false };
  await deleteApp(id);
  return { ok: true };
}

/** Sends a signed connection.test to the app's webhook and reports what came back. */
export async function testWebhook(id: string): Promise<{ ok: boolean; message: string }> {
  const x = await mine(id);
  if (!x?.app.webhook_url) return { ok: false, message: "Add a webhook URL first." };
  const secret = appSecret(x.app);
  if (!secret) return { ok: false, message: "Make a new secret first." };
  const body = JSON.stringify({ id: crypto.randomUUID(), type: "connection.test", version: 1, occurred_at: new Date().toISOString(), backfill: false, member: { id: x.me.id }, data: { test: true } });
  const { ts, sig } = signWith(secret, body);
  try {
    const res = await fetch(x.app.webhook_url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "ReadUpstream-Webhooks/1",
        "X-ReadUpstream-Event": "connection.test",
        "X-ReadUpstream-Timestamp": String(ts),
        "X-ReadUpstream-Signature": sig,
      },
      body,
      redirect: "manual",
      signal: AbortSignal.timeout(10_000),
    });
    return { ok: res.ok, message: res.ok ? `Your server answered ${res.status}.` : `Your server answered ${res.status}.` };
  } catch (e) {
    return { ok: false, message: `Couldn't reach it: ${e instanceof Error ? e.message : "network error"}` };
  }
}

/** A member disconnects a developer app. */
export async function disconnectApp(appId: string): Promise<{ ok: boolean }> {
  const me = await currentPerson();
  if (!me) return { ok: false };
  await revokeGrants(me.id, appId);
  return { ok: true };
}
