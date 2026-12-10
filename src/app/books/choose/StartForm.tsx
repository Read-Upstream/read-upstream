"use client";

import { useActionState } from "react";
import { startPoll, type ChooseState } from "./actions";

export function StartForm({ slugs }: { slugs: string[] }) {
  const [state, action, pending] = useActionState<ChooseState, FormData>(startPoll, null);
  return (
    <form action={action} className="card p-5">
      {slugs.map((s) => <input key={s} type="hidden" name="slug" value={s} />)}
      <label htmlFor="poll-title" className="label">Name the vote (optional)</label>
      <input id="poll-title" name="title" className="field" maxLength={80} placeholder="e.g. Our March book" />
      <button type="submit" className="mt-4 btn-primary" disabled={pending}>{pending ? "Making the link…" : "Make a vote link for my club"}</button>
      {state?.error && <p className="help mt-2" role="alert">{state.error}</p>}
      <p className="help mt-2">Anyone with the link can vote once from their phone. No sign-up.</p>
    </form>
  );
}
