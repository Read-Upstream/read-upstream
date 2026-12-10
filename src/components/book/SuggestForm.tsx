"use client";

import { useActionState } from "react";
import { suggestChange, type SuggestState } from "@/app/suggest-actions";
import { SUGGEST_SECTIONS } from "@/lib/suggest-sections";

/** "Suggest a change": a short form on every book page. No account needed. */
export function SuggestForm({ slug, title }: { slug: string; title: string }) {
  const [state, action, pending] = useActionState<SuggestState, FormData>(suggestChange, { status: "idle", message: "" });

  if (state.status === "ok")
    return (
      <div role="status" className="card p-5">
        <p className="serif text-subheading">Thank you.</p>
        <p className="mt-1 text-fg-muted">{state.message}</p>
      </div>
    );

  return (
    <details className="card p-5" open={state.status === "error"}>
      <summary className="cursor-pointer font-semibold">Suggest a change</summary>
      <p className="mt-2 text-sm text-fg-muted">Spot a mistake, or have a better question for clubs? Tell us. No account needed.</p>
      <form action={action} className="mt-4 space-y-4" noValidate>
        <input type="hidden" name="slug" value={slug} />
        <input type="hidden" name="title" value={title} />
        <div>
          <label htmlFor="sg-section" className="label">Which part?</label>
          <select id="sg-section" name="section" className="field" defaultValue={SUGGEST_SECTIONS[0]}>
            {SUGGEST_SECTIONS.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="sg-body" className="label">What should change?</label>
          <textarea id="sg-body" name="body" rows={4} maxLength={2000} required className="field" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="sg-name" className="label">Your name, for the credit (optional)</label>
            <input id="sg-name" name="name" maxLength={80} autoComplete="name" className="field" />
          </div>
          <div>
            <label htmlFor="sg-email" className="label">Email, if you&rsquo;d like a reply (optional)</label>
            <input id="sg-email" name="email" type="email" maxLength={254} autoComplete="email" className="field" />
          </div>
        </div>
        <div aria-hidden="true" className="absolute -left-[9999px]">
          <label htmlFor="sg-website">Leave this empty</label>
          <input id="sg-website" name="website" tabIndex={-1} autoComplete="off" />
        </div>
        {state.status === "error" && <p role="alert" className="font-semibold">{state.message}</p>}
        <button disabled={pending} className="btn-primary">{pending ? "Sending…" : "Send suggestion"}</button>
      </form>
    </details>
  );
}
