import { cookies } from "next/headers";
import { currentPerson } from "@/lib/members";
import {
  appConfig,
  deliverPending,
  emit,
  getConnection,
  redirectUri,
  saveConnection,
  sealToken,
  siteUrl,
  syncUpcoming,
  DEFAULT_TOPICS,
} from "@/lib/connections";

export const dynamic = "force-dynamic";

const back = (q: string) => Response.redirect(`${siteUrl()}/me/settings?${q}#connected-apps`, 303);

/** The app sends the member back here with a code; trade it for a link token. */
export async function GET(req: Request, { params }: { params: Promise<{ app: string }> }) {
  const { app: appId } = await params;
  const app = appConfig();
  if (!app || app.id !== appId) return new Response("Not found", { status: 404 });
  const me = await currentPerson();
  if (!me) return Response.redirect(`${siteUrl()}/signin?next=/me/settings`, 303);

  const url = new URL(req.url);
  const jar = await cookies();
  const raw = jar.get(`ru_connect_${app.id}`)?.value;
  jar.delete({ name: `ru_connect_${app.id}`, path: `/connect/${app.id}` });
  let saved: { state: string; verifier: string; person: string } | null = null;
  try {
    saved = raw ? JSON.parse(raw) : null;
  } catch {}
  if (!saved || saved.state !== url.searchParams.get("state") || saved.person !== me.id) return back("error=expired");
  if (url.searchParams.get("error")) return back("error=declined");
  const code = url.searchParams.get("code");
  if (!code) return back("error=failed");

  let token: string | null = null;
  let label: string | null = null;
  try {
    const res = await fetch(app.tokenUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri: redirectUri(app),
        client_id: app.clientId,
        client_secret: app.clientSecret,
        code_verifier: saved.verifier,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    const j = (await res.json().catch(() => null)) as { access_token?: unknown; account_label?: unknown } | null;
    if (res.ok && typeof j?.access_token === "string" && j.access_token.length >= 16) {
      token = j.access_token;
      label = typeof j.account_label === "string" ? j.account_label.slice(0, 120) : null;
    } else console.error("connect token", res.status);
  } catch (e) {
    console.error("connect token", e);
  }
  if (!token) return back("error=failed");

  const existing = await getConnection(me.id, app.id);
  await saveConnection({
    person_id: me.id,
    app: app.id,
    token_enc: sealToken(app, token),
    account_label: label,
    topics: existing?.topics ?? DEFAULT_TOPICS,
    clubs_off: existing?.clubs_off ?? [],
    status: "active",
    backfilled_at: existing?.backfilled_at ?? null,
  });
  await emit(me.id, "connection.test", {});
  await syncUpcoming(me.id);
  await deliverPending(me.id);
  return back(existing?.backfilled_at ? "connected=1" : "connected=1&ask=history");
}
