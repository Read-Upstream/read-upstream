import "server-only";
import { appByClientId, grantsOf } from "./api";
import { currentPerson } from "./members";

/**
 * An app can send a parent here to start a club or a read-a-thon, and get them back afterwards (docs/api.md, "Start a
 * club or a read-a-thon from your app"). The way back is only ever one of the addresses the app registered at
 * /developers/apps, checked again on every page that shows it.
 */

type Query = Record<string, string | string[] | undefined>;

export type FromApp = {
  name: string;
  /** Where the button goes, in words: the address's host, or an app scheme. */
  host: string;
  /** Back without starting anything. */
  cancelHref: string;
  /** The same parameters, to carry to the next page. */
  carry: string;
};

const PARAMS = ["client_id", "redirect_uri", "state"] as const;
const one = (v: Query[string]) => (typeof v === "string" ? v : "");

function backTo(redirectUri: string, state: string, params: Record<string, string>) {
  const u = new URL(redirectUri);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  if (state) u.searchParams.set("state", state);
  return u.toString();
}

/** The app that sent this visitor, "unregistered" if its return address isn't one it registered, or null. */
export async function fromApp(q: Query): Promise<FromApp | "unregistered" | null> {
  const [clientId, redirectUri, state] = PARAMS.map((p) => one(q[p]));
  if (!clientId && !redirectUri) return null;
  const app = await appByClientId(clientId);
  if (!app || app.disabled || !app.redirect_uris.includes(redirectUri) || state.length > 500) return "unregistered";
  return {
    name: app.name,
    host: new URL(redirectUri).host || redirectUri,
    cancelHref: backTo(redirectUri, state, { result: "cancelled" }),
    carry: new URLSearchParams({ client_id: clientId, redirect_uri: redirectUri, ...(state ? { state } : {}) }).toString(),
  };
}

export type WayBack = { name: string; host: string; href: string };

/**
 * The way back once the club or read-a-thon exists. Its id goes along only if the member has connected this app: a
 * read-a-thon's id opens its invite, which can be private.
 */
export async function wayBack(q: Query, made: { club: string } | { read_a_thon: string }): Promise<WayBack | null> {
  const from = await fromApp(q);
  if (!from || from === "unregistered") return null;
  const me = await currentPerson();
  const connected = me ? (await grantsOf(me.id)).some((g) => g.app.client_id === one(q.client_id) && g.scopes.includes("reading:read")) : false;
  return { name: from.name, host: from.host, href: backTo(one(q.redirect_uri), one(q.state), { result: "created", ...(connected ? made : {}) }) };
}
