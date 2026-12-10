import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { appsOwnedBy } from "@/lib/api";
import { currentPerson } from "@/lib/members";
import { AppEditor, NewApp } from "./AppForms";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your apps", robots: { index: false } };

export default async function Apps() {
  const me = await currentPerson();
  if (!me) redirect("/signin?next=/developers/apps");
  const apps = await appsOwnedBy(me.id);
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <Link href="/developers" className="link text-sm">‹ Developers</Link>
      <h1 className="mt-4 text-title">Your apps</h1>
      <p className="mt-3 text-lg">
        Register an app to get a client ID and secret. Members approve it on Read Upstream before it sees anything of theirs.
      </p>
      <div className="mt-8 space-y-6">
        {apps.map((a) => (
          <AppEditor
            key={a.id}
            app={{
              id: a.id,
              client_id: a.client_id,
              name: a.name,
              homepage: a.homepage,
              description: a.description,
              redirect_uris: a.redirect_uris,
              webhook_url: a.webhook_url,
            }}
          />
        ))}
        <NewApp />
      </div>
    </div>
  );
}
