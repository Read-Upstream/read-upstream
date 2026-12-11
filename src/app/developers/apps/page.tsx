import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { appsOwnedBy } from "@/lib/api";
import { currentPerson } from "@/lib/members";
import { AppEditor, NewApp } from "./AppForms";
import { PageTitle } from "@/components/PageTitle";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your apps", robots: { index: false } };

export default async function Apps() {
  const me = await currentPerson();
  if (!me) redirect("/signin?next=/developers/apps");
  const apps = await appsOwnedBy(me.id);
  return (
    <div className="page page-reading py-10">
      <PageTitle
        crumbs={[{ label: "Developers", href: "/developers" }, { label: "Your apps" }]}
        title="Your apps"
        lead="Register an app to get a client ID and secret. Members approve it on Read Upstream before it sees anything of theirs."
      />
      <div className="space-y-6">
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
