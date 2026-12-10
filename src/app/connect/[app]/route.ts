import { cookies } from "next/headers";
import { createHash, randomBytes } from "crypto";
import { currentPerson } from "@/lib/members";
import { appConfig, getConnection, redirectUri, siteUrl, DEFAULT_TOPICS } from "@/lib/connections";

export const dynamic = "force-dynamic";

/** Starts linking: sends the member to the app's approval screen (OAuth code + PKCE). */
export async function GET(_req: Request, { params }: { params: Promise<{ app: string }> }) {
  const { app: appId } = await params;
  const app = appConfig();
  if (!app || app.id !== appId) return new Response("Not found", { status: 404 });
  const me = await currentPerson();
  if (!me) return Response.redirect(`${siteUrl()}/signin?next=/me/connections`, 303);

  const state = randomBytes(24).toString("base64url");
  const verifier = randomBytes(48).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const jar = await cookies();
  jar.set(`ru_connect_${app.id}`, JSON.stringify({ state, verifier, person: me.id }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: `/connect/${app.id}`,
    maxAge: 15 * 60,
  });

  const existing = await getConnection(me.id, app.id);
  const u = new URL(app.authorizeUrl);
  u.searchParams.set("response_type", "code");
  u.searchParams.set("client_id", app.clientId);
  u.searchParams.set("redirect_uri", redirectUri(app));
  u.searchParams.set("state", state);
  u.searchParams.set("code_challenge", challenge);
  u.searchParams.set("code_challenge_method", "S256");
  u.searchParams.set("scope", (existing?.topics ?? DEFAULT_TOPICS).join(" "));
  u.searchParams.set("login_hint_name", me.name);
  return Response.redirect(u.toString(), 303);
}
