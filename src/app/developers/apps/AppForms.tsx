"use client";

import { useActionState, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Fact, SavedFacts } from "@/components/Saved";
import { newSecret, registerApp, removeApp, saveApp, testWebhook, type AppFormState } from "@/app/developer-actions";

type App = {
  id: string;
  client_id: string;
  name: string;
  homepage: string | null;
  description: string | null;
  redirect_uris: string[];
  webhook_url: string | null;
};

function Fields({ app }: { app?: App }) {
  return (
    <div className="space-y-4">
      <label className="block">
        <span className="font-semibold">App name</span>
        <input name="name" required maxLength={60} defaultValue={app?.name} className="field mt-1" />
      </label>
      <label className="block">
        <span className="font-semibold">What it does</span>
        <span className="block text-sm text-fg-muted">Members see this when they approve it.</span>
        <input name="description" maxLength={300} defaultValue={app?.description ?? ""} className="field mt-1" />
      </label>
      <label className="block">
        <span className="font-semibold">Website</span>
        <input name="homepage" type="url" placeholder="e.g. https://yourapp.com" defaultValue={app?.homepage ?? ""} className="field mt-1" />
      </label>
      <label className="block">
        <span className="font-semibold">Redirect URIs</span>
        <span className="block text-sm text-fg-muted">One per line. Exactly where members return after approving.</span>
        <textarea name="redirect_uris" rows={2} required defaultValue={app?.redirect_uris.join("\n")} className="field mt-1 font-mono text-sm" />
      </label>
      <label className="block">
        <span className="font-semibold">Webhook URL (optional)</span>
        <span className="block text-sm text-fg-muted">We&rsquo;ll POST members&rsquo; activity here, signed with your secret.</span>
        <input name="webhook_url" type="url" placeholder="e.g. https://yourapp.com/webhooks/read-upstream" defaultValue={app?.webhook_url ?? ""} className="field mt-1" />
      </label>
    </div>
  );
}

function Secret({ value }: { value: string }) {
  return (
    <div className="mt-3 rounded border border-line p-3">
      <p className="text-sm font-semibold">Client secret (shown once)</p>
      <code className="mt-1 block break-all text-sm">{value}</code>
    </div>
  );
}

export function NewApp() {
  const router = useRouter();
  const [state, action, pending] = useActionState(async (p: AppFormState, f: FormData) => {
    const r = await registerApp(p, f);
    if (r.status === "ok") router.refresh();
    return r;
  }, { status: "idle" } as AppFormState);
  return (
    <section className="card p-5">
      <h2 className="serif text-subheading">Register an app</h2>
      {state.status === "ok" ? (
        <div className="mt-3">
          <p>{state.message}</p>
          <p className="mt-2 text-sm">
            Client ID: <code>{state.clientId}</code>
          </p>
          {state.secret && <Secret value={state.secret} />}
        </div>
      ) : (
        <form action={action} className="mt-4">
          <Fields />
          {state.status === "error" && <p className="mt-3 font-semibold">{state.message}</p>}
          <button className="btn-primary mt-5" disabled={pending}>Register</button>
        </form>
      )}
    </section>
  );
}

export function AppEditor({ app }: { app: App }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [state, action, pending] = useActionState(async (prev: AppFormState, fd: FormData) => {
    const r = await saveApp(app.id, prev, fd);
    if (r.status === "ok") {
      setEditing(false);
      router.refresh();
    }
    return r;
  }, { status: "idle" } as AppFormState);
  const [secret, setSecret] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const [sure, setSure] = useState(false);
  return (
    <section className="card p-5">
      <h2 className="serif text-subheading">{app.name}</h2>
      <p className="mt-1 text-sm">
        Client ID: <code>{app.client_id}</code>
      </p>
      {secret && <Secret value={secret} />}
      {note && <p className="mt-3 text-sm">{note}</p>}
      <div className="mt-3 flex flex-wrap gap-3">
        <button
          type="button"
          className="btn-secondary btn-sm"
          disabled={busy}
          onClick={() =>
            start(async () => {
              const r = await newSecret(app.id);
              if (r.ok) {
                setSecret(r.secret);
                setNote("The old secret stopped working just now.");
              }
            })
          }
        >
          New secret
        </button>
        {app.webhook_url && (
          <button
            type="button"
            className="btn-secondary btn-sm"
            disabled={busy}
            onClick={() => start(async () => setNote((await testWebhook(app.id)).message))}
          >
            Send a test webhook
          </button>
        )}
      </div>
      {!editing ? (
        <SavedFacts className="mt-4" onEdit={() => setEditing(true)}>
          <Fact label="What it does" wide>{app.description}</Fact>
          <Fact label="Website">{app.homepage}</Fact>
          <Fact label="Webhook URL">{app.webhook_url}</Fact>
          <Fact label="Redirect URIs" wide>
            {app.redirect_uris.length ? <ul className="space-y-0.5 break-all">{app.redirect_uris.map((u) => <li key={u}><code>{u}</code></li>)}</ul> : null}
          </Fact>
        </SavedFacts>
      ) : (
      <div className="mt-4">
        <form action={action} className="mt-4">
          <Fields app={app} />
          {state.status !== "idle" && <p className="mt-3 font-semibold">{state.message}</p>}
          <div className="mt-5 flex flex-wrap gap-3">
            <button className="btn-primary" disabled={pending}>Save</button>
            <button type="button" className="btn-secondary" onClick={() => setEditing(false)}>Cancel</button>
          </div>
        </form>
        <div className="mt-6 border-t border-line pt-4">
          {!sure ? (
            <button type="button" className="btn-secondary btn-sm" onClick={() => setSure(true)}>Delete app</button>
          ) : (
            <div>
              <p>Delete {app.name}? Every member&rsquo;s connection to it ends.</p>
              <button
                type="button"
                className="btn-primary btn-sm mt-3"
                disabled={busy}
                onClick={() =>
                  start(async () => {
                    await removeApp(app.id);
                    router.refresh();
                  })
                }
              >
                Delete
              </button>
            </div>
          )}
        </div>
      </div>
      )}
    </section>
  );
}
