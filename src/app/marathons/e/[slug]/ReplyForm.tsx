"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { replyToMarathon, type ReplyState } from "@/app/marathon-actions";
import { HELPS, dateLabel } from "@/lib/marathon-event-types";

const STRENGTH = [
  [1, "Just starting"],
  [2, "Getting there"],
  [3, "Steady"],
  [4, "Strong"],
  [5, "Very strong"],
] as const;

export function ReplyForm({ slug, dates, days, final, host }: { slug: string; dates: string[]; days: number; final: boolean; host: string }) {
  const [state, setState] = useState<ReplyState>({ status: "idle", message: "" });
  const [pending, startTransition] = useTransition();
  const [kids, setKids] = useState(1);
  const err = state.status === "error" ? state : null;

  if (state.status === "ok")
    return (
      <div aria-live="polite">
        <p className="serif text-2xl">Thanks, {state.name}. {host} has your reply.</p>
        <p className="mt-2">Final details will come from {host} directly. Need to change something? Reply again and mention it in the note.</p>
        <p className="mt-4">
          While you&rsquo;re here: <Link href="/marathons" className="font-semibold underline">how a marathon works</Link>, or{" "}
          <Link href="/start" className="font-semibold underline">start a book club</Link> of your own.
        </p>
      </div>
    );

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(async () => setState(await replyToMarathon(state, data)));
  }

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      <input type="hidden" name="slug" value={slug} />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

      <fieldset>
        <legend className="label">{final ? "Can you make it?" : "Which dates work?"}</legend>
        <div className="mt-1 space-y-2">
          {dates.map((d) => (
            <div key={d} className="rounded-md border border-rule p-3">
              <p className="font-semibold">{dateLabel(d, days)}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {(["yes", "maybe", "no"] as const).map((a) => (
                  <label
                    key={a}
                    className="flex min-h-11 cursor-pointer items-center rounded-md border-[1.5px] border-stream bg-card px-4 font-semibold capitalize has-[:checked]:border-ink has-[:checked]:bg-ink has-[:checked]:text-paper has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-ink"
                  >
                    <input type="radio" name={`ans:${d}`} value={a} className="sr-only" defaultChecked={a === "yes" && final} />
                    {a === "yes" ? "Yes" : a === "maybe" ? "Maybe" : "No"}
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="r-name" className="label">Your name</label>
          <input id="r-name" name="name" className="field" autoComplete="name" required />
          {err?.field === "name" && <p role="alert" className="mt-1 font-semibold">{err.message}</p>}
        </div>
        <div>
          <label htmlFor="r-contact" className="label">Email or phone</label>
          <input id="r-contact" name="contact" className="field" autoComplete="email" required />
          {err?.field === "contact" && <p role="alert" className="mt-1 font-semibold">{err.message}</p>}
        </div>
      </div>

      <fieldset>
        <legend className="label">Kids coming</legend>
        <p className="mb-2 text-sm text-muted">
          First names only. How strong a reader each one is helps {host} give the hardest passages to confident readers, so nobody gets stuck.
        </p>
        <ul className="space-y-2">
          {Array.from({ length: kids }, (_, i) => (
            <li key={i} className="grid grid-cols-[1fr_9rem] gap-2">
              <input name="kidName" aria-label={`Kid ${i + 1} first name`} placeholder={`First name`} className="field" />
              <select name="kidStrength" aria-label={`Kid ${i + 1} reading`} defaultValue={3} className="field">
                {STRENGTH.map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
            </li>
          ))}
        </ul>
        <div className="mt-2 flex gap-4">
          <button type="button" className="text-sm font-semibold underline" onClick={() => setKids((k) => Math.min(12, k + 1))}>
            Add another kid
          </button>
          {kids > 1 && (
            <button type="button" className="text-sm font-semibold underline" onClick={() => setKids((k) => k - 1)}>
              Remove one
            </button>
          )}
        </div>
        {err?.field === "kids" && <p role="alert" className="mt-1 font-semibold">{err.message}</p>}
      </fieldset>

      <div className="max-w-40">
        <label htmlFor="r-adults" className="label">Adults coming</label>
        <input id="r-adults" name="adults" type="number" min={0} max={20} defaultValue={1} className="field" />
      </div>

      <fieldset>
        <legend className="label">Can you help?</legend>
        <div className="grid gap-1 sm:grid-cols-2">
          {HELPS.map(([id, label]) => (
            <label key={id} className="flex min-h-11 items-center gap-2">
              <input type="checkbox" name="help" value={id} />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="r-food" className="label">Allergies or food needs (optional)</label>
        <input id="r-food" name="foodNeeds" className="field" />
      </div>
      <div>
        <label htmlFor="r-note" className="label">Anything else (optional)</label>
        <textarea id="r-note" name="note" rows={2} className="field" />
      </div>

      <label className="flex items-start gap-2">
        <input type="checkbox" name="adult" value="yes" className="mt-1" />
        <span>I&rsquo;m a parent or another adult replying for my family.</span>
      </label>
      {err?.field === "adult" && <p role="alert" className="font-semibold">{err.message}</p>}
      {err && !err.field && <p role="alert" className="font-semibold">{err.message}</p>}

      <button className="btn-primary w-full sm:w-auto" disabled={pending}>
        {pending ? "Sending…" : "Send my reply"}
      </button>
    </form>
  );
}
