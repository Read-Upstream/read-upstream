import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { appByClientId, parseScopes } from "@/lib/api";
import { currentPerson } from "@/lib/members";
import { SCOPES } from "@/lib/connections";
import { approveApp, denyApp } from "@/app/oauth-actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Connect an app", robots: { index: false } };

type Q = Record<string, string | undefined>;

function Problem({ text }: { text: string }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <p className="eyebrow">Connect an app</p>
      <h1 className="mt-1 text-title">This link doesn&rsquo;t work</h1>
      <p className="mt-4 text-lg">{text}</p>
    </div>
  );
}

/** Where a member approves a developer's app (OAuth 2.0 authorization endpoint, PKCE required). */
export default async function Authorize({ searchParams }: { searchParams: Promise<Q> }) {
  const q = await searchParams;
  const app = await appByClientId(q.client_id ?? "");
  if (!app || app.disabled) return <Problem text="The app that sent you here isn't registered with Read Upstream." />;
  const redirectUri = q.redirect_uri ?? "";
  if (!app.redirect_uris.includes(redirectUri))
    return <Problem text={`${app.name} sent you here with a return address it hasn't registered, so we stopped. Let the app's makers know.`} />;
  const back = (params: Record<string, string>) => {
    const u = new URL(redirectUri);
    for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
    if (q.state) u.searchParams.set("state", q.state);
    return u.toString();
  };
  if (q.response_type !== "code") redirect(back({ error: "unsupported_response_type" }));
  if (!q.code_challenge || q.code_challenge_method !== "S256" || !/^[A-Za-z0-9_-]{43,128}$/.test(q.code_challenge))
    redirect(back({ error: "invalid_request", error_description: "PKCE with S256 is required" }));

  const me = await currentPerson();
  if (!me) {
    const here = `/oauth/authorize?${new URLSearchParams(Object.entries(q).filter((e): e is [string, string] => typeof e[1] === "string")).toString()}`;
    redirect(`/signin?next=${encodeURIComponent(here)}`);
  }
  const scopes = parseScopes(q.scope);
  const host = new URL(redirectUri).host || redirectUri;
  const ask = { clientId: app.client_id, redirectUri, state: q.state ?? "", challenge: q.code_challenge!, scopes };

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <p className="eyebrow">Signed in as {me.name}</p>
      <h1 className="mt-1 text-title">Connect {app.name}?</h1>
      {app.description && <p className="mt-3 text-lg">{app.description}</p>}
      {app.homepage && (
        <p className="mt-2 text-sm text-fg-muted">
          Made by the people at{" "}
          <a href={app.homepage} className="link" rel="noopener noreferrer" target="_blank">
            {new URL(app.homepage).host}
          </a>
          , not by Read Upstream.
        </p>
      )}
      <section className="card mt-6 p-5">
        <h2 className="serif text-subheading">{app.name} will be able to</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>See your name</li>
          {scopes.map((s) => (
            <li key={s}>{SCOPES[s].label}</li>
          ))}
          {app.webhook_url && <li>Hear about your reading as it happens</li>}
        </ul>
        <h2 className="serif mt-5 text-subheading">It won&rsquo;t see</h2>
        <p className="mt-1 text-fg-muted">Your email or password, other members&rsquo; names or reviews, organizer links, or meeting addresses.</p>
      </section>
      <p className="mt-4 text-sm text-fg-muted">
        You can disconnect it any time from My clubs → Connected apps. You&rsquo;ll go back to {host}.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <form action={approveApp.bind(null, ask)}>
          <button className="btn-primary">Connect</button>
        </form>
        <form action={denyApp.bind(null, { clientId: app.client_id, redirectUri, state: q.state ?? "" })}>
          <button className="btn-secondary">Cancel</button>
        </form>
      </div>
    </div>
  );
}
