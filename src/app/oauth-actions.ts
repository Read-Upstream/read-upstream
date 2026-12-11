"use server";

import { redirect } from "next/navigation";
import { appByClientId, createCode, parseScopes } from "@/lib/api";
import { currentPerson } from "@/lib/members";

function back(redirectUri: string, params: Record<string, string>, state: string) {
  const u = new URL(redirectUri);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  if (state) u.searchParams.set("state", state);
  return u.toString();
}

export async function approveApp(ask: { clientId: string; redirectUri: string; state: string; challenge: string; scopes: string[] }) {
  const me = await currentPerson();
  if (!me) redirect("/signin");
  // Check everything again: the form's values came through the browser.
  const app = await appByClientId(ask.clientId);
  if (!app || app.disabled || !app.redirect_uris.includes(ask.redirectUri) || !/^[A-Za-z0-9_-]{43,128}$/.test(ask.challenge)) redirect("/me/settings#connected-apps");
  const code = await createCode(app, me.id, parseScopes(ask.scopes.join(" ")), ask.redirectUri, ask.challenge);
  redirect(back(ask.redirectUri, { code }, ask.state));
}

export async function denyApp(ask: { clientId: string; redirectUri: string; state: string }) {
  const app = await appByClientId(ask.clientId);
  if (!app || !app.redirect_uris.includes(ask.redirectUri)) redirect("/me/settings");
  redirect(back(ask.redirectUri, { error: "access_denied" }, ask.state));
}
