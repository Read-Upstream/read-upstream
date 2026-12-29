import Link from "next/link";
import { IconGitHub } from "@/components/Icons";
import type { Metadata } from "next";
import { SITE } from "@/lib/site";
import { LIMIT_IP, LIMIT_TOKEN } from "@/lib/api";
import { SCOPES } from "@/lib/connections";
import { PageTitle } from "@/components/PageTitle";

export const metadata: Metadata = {
  title: "Developers",
  description: "Build on Read Upstream: open book and club data, Sign in with Read Upstream, member reading with their permission, and webhooks.",
};

const API = `${SITE.url}/api/v1`;
const DOCS = `${SITE.repo}/blob/main/docs/api.md`;

const PUBLIC = [
  ["GET /clubs", "Clubs on the network page"],
  ["GET /clubs/{slug}", "A club and its whole reading record"],
  ["GET /books?q=&list=", "Search the book catalog"],
  ["GET /books/{slug}", "One book"],
  ["GET /lists", "The book lists, with credits"],
  ["GET /marathons", "Read-aloud marathon books"],
];
const MEMBER = [
  ["GET /me", "Who approved you, and your scopes"],
  ["GET /me/clubs", "Their clubs and role"],
  ["GET /me/meetings?when=upcoming", "Their meetings, RSVPs, attendance"],
  ["GET /me/reading", "Books they finished"],
  ["POST /me/meetings/{id}/rsvp", "RSVP for them"],
  ["POST /me/meetings/{id}/review", "Mark the book finished, with a rating"],
];

function Table({ rows }: { rows: string[][] }) {
  return (
    <ul className="mt-3">
      {rows.map(([e, what]) => (
        <li key={e} className="flex flex-wrap items-baseline gap-x-4 py-2">
          <code className="text-sm">{e}</code>
          <span className="text-fg-muted">{what}</span>
        </li>
      ))}
    </ul>
  );
}

export default function Developers() {
  return (
    <div className="page page-reading py-10">
      <PageTitle
        title="Build on Read Upstream"
        lead={<>
          Read Upstream is open source, and so is its data. Any app can show what clubs are reading, let people sign in with Read
          Upstream, and, with a member&rsquo;s permission, check off the books they read and the meetings they go to.
        </>}
      />
      <div className="flex flex-wrap gap-3">
        <Link href="/developers/apps" className="btn-primary">Register an app</Link>
        <a href={DOCS} className="btn-secondary">
          <IconGitHub />
          Full reference
        </a>
      </div>

      <section className="mt-10">
        <h2 className="text-heading">Open data, no key</h2>
        <p className="mt-2">
          Call it from anywhere, up to {LIMIT_IP} requests a minute. Data is under CC BY 4.0: credit Read Upstream with a link.
        </p>
        <pre className="card mt-3 overflow-x-auto p-4 text-sm">{`curl ${API}/clubs`}</pre>
        <Table rows={PUBLIC} />
      </section>

      <section className="mt-10">
        <h2 className="text-heading">A member&rsquo;s reading, with their permission</h2>
        <p className="mt-2">
          Members approve your app on Read Upstream (OAuth 2.0 with PKCE). They see exactly what you asked for, and can disconnect
          any time from My clubs. You never see their email or anyone else&rsquo;s data. Up to {LIMIT_TOKEN} requests a minute per
          member.
        </p>
        <ol className="mt-4 list-decimal space-y-2 pl-5">
          <li>
            <Link href="/developers/apps" className="link">Register your app</Link> for a client ID and secret.
          </li>
          <li>
            Send the member to <code className="text-sm">{SITE.url}/oauth/authorize</code> with your client ID, redirect URI,
            scopes, state and a PKCE challenge.
          </li>
          <li>
            Trade the code at <code className="text-sm">POST {API}/oauth/token</code> for a token.
          </li>
          <li>
            Call the API with <code className="text-sm">Authorization: Bearer rut_…</code>.
          </li>
        </ol>
        <h3 className="serif mt-6 text-subheading">Scopes</h3>
        <ul className="mt-2">
          {Object.entries(SCOPES).map(([k, v]) => (
            <li key={k} className="flex flex-wrap items-baseline gap-x-4 py-2">
              <code className="text-sm">{k}</code>
              <span className="text-fg-muted">{v.label}</span>
            </li>
          ))}
        </ul>
        <Table rows={MEMBER} />
      </section>

      <section className="mt-10">
        <h2 className="text-heading">Start a club or a read-a-thon from your app</h2>
        <p className="mt-2">
          Link to <code className="text-sm">/start</code> or <code className="text-sm">/read-a-thons/invite</code> with details filled
          in. Add your client ID and a redirect URI you registered, and the parent gets a button back to your app once it&rsquo;s made.
        </p>
        <pre className="card mt-3 overflow-x-auto p-4 text-sm">{`${SITE.url}/start?audience=family&town=Provo, Utah&book=The Hobbit
  &client_id=ruc_…&redirect_uri=https://yourapp.example/back&state=…`}</pre>
        <p className="mt-3">
          <a href={`${DOCS}#start-a-club-or-a-read-a-thon-from-your-app`} className="link">Every detail you can fill in</a>
        </p>
      </section>

      <section className="mt-10">
        <h2 className="text-heading">Webhooks</h2>
        <p className="mt-2">
          Add a webhook URL and we&rsquo;ll POST each member&rsquo;s activity as it happens: clubs joined, upcoming meetings,
          RSVPs, attendance, books finished, hosting, and read-a-thons with every date change. Each is signed with your secret
          (HMAC-SHA256), comes one at a time per member, and is retried if your server is down.
        </p>
      </section>

      <section className="mt-10">
        <h2 className="text-heading">Family apps</h2>
        <p className="mt-2">
          If your app handles kids&rsquo; reading at home, Read Upstream can list it for parents once it meets our{" "}
          <Link href="/developers/family-apps" className="link">standard for family apps</Link>.
        </p>
      </section>

      <section className="mt-10">
        <h2 className="text-heading">Fair use</h2>
        <p className="mt-2">
          Keep only what you need, never contact members through data you got here, and don&rsquo;t resell it. Apps that mislead
          members are switched off. Questions or ideas?{" "}
          <a href={`${SITE.repo}/issues`} className="link">Open an issue</a>.
        </p>
      </section>
    </div>
  );
}
