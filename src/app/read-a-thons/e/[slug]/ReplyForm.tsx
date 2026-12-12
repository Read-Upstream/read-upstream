"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { replyToMarathon, type ReplyState } from "@/app/marathon-actions";
import { HELPS, shortDateLabel, type Help } from "@/lib/marathon-event-types";


/**
 * A family's RSVP. `chaperone`: the shorter sign-up to chaperone on the invite page (Jordan, 11 Dec): no kids, one
 * adult, the chaperone help ticked (overnight too when kids sleep over). It is still a reply, so the organizer sees it
 * with the others, under "Chaperone".
 */
export function ReplyForm({
  slug,
  dates,
  days,
  final,
  host,
  chaperone,
  askHelp = [],
  secondNight,
}: {
  slug: string;
  dates: string[];
  days: number;
  final: boolean;
  host: string;
  chaperone?: "day" | "overnight";
  /** The help the organizer chose to ask for; none, no "Can you help?". */
  askHelp?: Help[];
  /** The day an optional second night follows ("Saturday", "Day 2"); unset when there isn't one. */
  secondNight?: string;
}) {
  const [state, setState] = useState<ReplyState>({ status: "idle", message: "" });
  const [pending, startTransition] = useTransition();
  const [kids, setKids] = useState(1);
  const err = state.status === "error" ? state : null;

  if (state.status === "ok")
    return (
      <div aria-live="polite">
        <p className="serif text-heading">Thanks, {state.name}. {chaperone ? `${host} knows you can chaperone.` : `${host} has your family's RSVP.`}</p>
        <p className="mt-2">Final details will come from {host} directly. Need to change something? Reply again and mention it in the note.</p>
        <p className="mt-4">
          While you&rsquo;re here: <Link href="/read-a-thons" className="link">how a read-a-thon works</Link>, or{" "}
          <Link href="/start" className="link">start a book club</Link> of your own.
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
      {chaperone && (
        <>
          <input type="hidden" name="help" value="chaperone" />
          {chaperone === "overnight" && <input type="hidden" name="help" value="overnight" />}
          <input type="hidden" name="adults" value="1" />
        </>
      )}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

      <fieldset>
        <legend className="label">{final ? "Can you make it?" : "Which dates work?"}</legend>
        <div className="mt-1 space-y-2">
          {dates.map((d) => (
            <div key={d} className="inset">
              <p className="font-semibold">{shortDateLabel(d, days)}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {(["yes", "maybe", "no"] as const).map((a) => (
                  <label
                    key={a}
                    className="chip capitalize"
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

      <div className="grid gap-4 @xl:grid-cols-2">
        <div>
          <label htmlFor={`r-name${chaperone ? "-c" : ""}`} className="label">{chaperone ? "Your name (the chaperone)" : "Your name (parent or guardian)"}</label>
          <input id={`r-name${chaperone ? "-c" : ""}`} name="name" className="field" autoComplete="name" required />
          {err?.field === "name" && <p role="alert" className="mt-1 font-semibold">{err.message}</p>}
        </div>
        <div>
          <label htmlFor={`r-contact${chaperone ? "-c" : ""}`} className="label">Email or phone</label>
          <input id={`r-contact${chaperone ? "-c" : ""}`} name="contact" className="field" autoComplete="email" required />
          {err?.field === "contact" && <p role="alert" className="mt-1 font-semibold">{err.message}</p>}
        </div>
      </div>

      {chaperone && secondNight && (
        <label className="flex min-h-11 items-center gap-2">
          <input type="checkbox" name="help" value="secondNight" />
          I can stay the second night too (after {secondNight})
        </label>
      )}

      {!chaperone && (
        <>
      <fieldset>
        <legend className="label">Kids you&rsquo;re replying for</legend>
        <p className="mb-2 text-sm text-fg-muted">First names only.</p>
        <ul className="space-y-2">
          {Array.from({ length: kids }, (_, i) => (
            <li key={i}>
              <input name="kidName" aria-label={`Kid ${i + 1} first name`} placeholder="First name" className="field" />
            </li>
          ))}
        </ul>
        <div className="mt-2 flex gap-4">
          <button type="button" className="link text-sm" onClick={() => setKids((k) => Math.min(12, k + 1))}>
            Add another kid
          </button>
          {kids > 1 && (
            <button type="button" className="link text-sm" onClick={() => setKids((k) => k - 1)}>
              Remove one
            </button>
          )}
        </div>
        {err?.field === "kids" && <p role="alert" className="mt-1 font-semibold">{err.message}</p>}
      </fieldset>

      {secondNight && (
      <fieldset>
        <legend className="label">Staying the second night (after {secondNight})?</legend>
        <div className="mt-1 flex flex-wrap gap-2">
          <label className="chip">
            <input type="radio" name="help" value="secondNight" className="sr-only" />
            Yes, they&rsquo;re staying
          </label>
          <label className="chip">
            <input type="radio" name="help" value="" className="sr-only" />
            No, home after the reading
          </label>
        </div>
      </fieldset>
      )}

      {askHelp.length > 0 && (
      <fieldset>
        <legend className="label">Can you help?</legend>
        <div className="grid gap-1 @xl:grid-cols-2">
          {HELPS.filter(([id]) => askHelp.includes(id)).map(([id, label]) => (
            <label key={id} className="flex min-h-11 items-center gap-2">
              <input type="checkbox" name="help" value={id} />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      )}

        </>
      )}

      <div>
        <label htmlFor={`r-food${chaperone ? "-c" : ""}`} className="label">Allergies or food needs (optional)</label>
        <input id={`r-food${chaperone ? "-c" : ""}`} name="foodNeeds" className="field" />
      </div>
      <div>
        <label htmlFor={`r-note${chaperone ? "-c" : ""}`} className="label">Anything else (optional)</label>
        <textarea id={`r-note${chaperone ? "-c" : ""}`} name="note" rows={2} className="field" />
      </div>

      <label className="flex items-start gap-2">
        <input type="checkbox" name="adult" value="yes" className="mt-1" />
        <span>{chaperone ? "I’m an adult, and I can chaperone." : <>I&rsquo;m a parent or another adult replying for my family.</>}</span>
      </label>
      {err?.field === "adult" && <p role="alert" className="font-semibold">{err.message}</p>}
      {err && !err.field && <p role="alert" className="font-semibold">{err.message}</p>}

      <button className="btn-primary w-full @xl:w-auto" disabled={pending}>
        {pending ? "Sending…" : chaperone ? "Sign up to chaperone" : "Send our RSVP"}
      </button>
    </form>
  );
}
