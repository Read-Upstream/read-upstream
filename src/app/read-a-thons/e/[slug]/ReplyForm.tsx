"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import * as Sentry from "@sentry/nextjs";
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
  const [errors, setErrors] = useState<Errors>({});
  const [pending, startTransition] = useTransition();
  const [kids, setKids] = useState(1);
  const done = useRef<HTMLDivElement>(null);
  const sfx = chaperone ? "-c" : "";
  const failed = Object.keys(errors).length > 0;

  // A sent RSVP replaces the form, so bring the thank-you into view: on a phone it can start well above the screen.
  useEffect(() => {
    if (state.status !== "ok") return;
    done.current?.scrollIntoView({ block: "center" });
    done.current?.focus({ preventScroll: true });
  }, [state.status]);

  if (state.status === "ok")
    return (
      <div ref={done} tabIndex={-1} aria-live="polite" className="outline-none">
        <p className="serif text-heading">Thanks, {state.name}. {chaperone ? `${host} knows you can chaperone.` : `${host} has your family's RSVP.`}</p>
        <p className="mt-2">Final details will come from {host} directly. Need to change something? Reply again and mention it in the note.</p>
        <p className="mt-4">
          While you&rsquo;re here: <Link href="/read-a-thons" className="link">how a read-a-thon works</Link>, or{" "}
          <Link href="/start" className="link">start a book club</Link> of your own.
        </p>
      </div>
    );

  /**
   * Jordan, 17 Dec: families tapped Send and nothing happened, because the message about a missing email or phone
   * showed beside the field, far above the button on a phone. Now required fields say so, every problem shows at its
   * field and again by the button, the first one is scrolled to, and a failed send says it didn't go through.
   */
  function show(found: Errors) {
    setErrors(found);
    const first = FIELDS.find((f) => found[f]);
    if (!first) return;
    const el = document.getElementById(`r-${first}${sfx}`);
    el?.scrollIntoView({ block: "center" });
    el?.focus({ preventScroll: true });
  }

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const found = check(data, Boolean(chaperone));
    if (Object.keys(found).length) return show(found);
    setErrors({});
    startTransition(async () => {
      try {
        const r = await replyToMarathon(state, data);
        setState(r);
        if (r.status === "error") show({ [r.field && FIELDS.includes(r.field as Field) ? r.field : "send"]: r.message });
      } catch (err) {
        Sentry.captureException(err);
        show({ send: "Your RSVP didn't go through. Check your connection, then tap the button again. If it keeps failing, reload the page and try once more." });
      }
    });
  }

  const fieldError = (f: Field) =>
    errors[f] && (
      <p id={`r-${f}${sfx}-err`} role="alert" className="mt-2 rounded-md bg-accent/20 px-3 py-2 font-semibold">
        {errors[f]}
      </p>
    );
  const invalid = (f: Field) => (errors[f] ? { "aria-invalid": true, "aria-describedby": `r-${f}${sfx}-err` } : {});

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
          <label htmlFor={`r-name${sfx}`} className="label">
            {chaperone ? "Your name (the chaperone)" : "Your name (parent or guardian)"} <Required />
          </label>
          <input id={`r-name${sfx}`} name="name" className="field" autoComplete="name" required {...invalid("name")} onInput={() => clear("name")} />
          {fieldError("name")}
        </div>
        <div>
          <label htmlFor={`r-contact${sfx}`} className="label">
            Email or phone <Required />
          </label>
          <p className="mb-1 text-sm text-fg-muted">So {host} can send you the final details.</p>
          <input id={`r-contact${sfx}`} name="contact" className="field" autoComplete="email" inputMode="email" required {...invalid("contact")} onInput={() => clear("contact")} />
          {fieldError("contact")}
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
        <legend className="label">
          Kids you&rsquo;re replying for <Required />
        </legend>
        <p className="mb-2 text-sm text-fg-muted">First names only. At least one.</p>
        <ul className="space-y-2">
          {Array.from({ length: kids }, (_, i) => (
            <li key={i}>
              <input
                id={i === 0 ? "r-kids" : undefined}
                name="kidName"
                aria-label={`Kid ${i + 1} first name`}
                placeholder="First name"
                className="field"
                {...(i === 0 ? invalid("kids") : {})}
                onInput={() => clear("kids")}
              />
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
        {fieldError("kids")}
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

      <div>
        <label className="flex items-start gap-2">
          <input id={`r-adult${sfx}`} type="checkbox" name="adult" value="yes" className="mt-1" {...invalid("adult")} onChange={() => clear("adult")} />
          <span>
            {chaperone ? "I’m an adult, and I can chaperone." : <>I&rsquo;m a parent or another adult replying for my family.</>} <Required />
          </span>
        </label>
        {fieldError("adult")}
      </div>

      {failed && (
        <div role="alert" className="rounded-md bg-accent/20 px-3 py-2">
          <p className="font-semibold">{errors.send ?? "Your RSVP hasn't been sent yet."}</p>
          {!errors.send && (
            <ul className="list-fish mt-1">
              {FIELDS.filter((f) => f !== "send" && errors[f]).map((f) => (
                <li key={f}>{errors[f]}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <button className="btn-primary w-full @xl:w-auto" disabled={pending}>
        {pending ? "Sending…" : chaperone ? "Sign up to chaperone" : "Send our RSVP"}
      </button>
    </form>
  );

  function clear(f: Field) {
    if (!errors[f]) return;
    setErrors((prev) => {
      const next = { ...prev };
      delete next[f];
      delete next.send;
      return next;
    });
  }
}

/** Fields that can be wrong, top to bottom; "send" is a send that failed. */
const FIELDS = ["name", "contact", "kids", "adult", "send"] as const;
type Field = (typeof FIELDS)[number];
type Errors = Partial<Record<Field, string>>;

function Required() {
  return <span className="text-sm font-normal text-fg-muted">(required)</span>;
}

/** The same checks the server makes (replyToMarathon), so a family hears about a gap before anything is sent. */
function check(data: FormData, chaperone: boolean): Errors {
  const v = (k: string) => String(data.get(k) ?? "").trim();
  const e: Errors = {};
  if (!v("name")) e.name = "Add your name.";
  if (v("contact").length < 3) e.contact = "Add an email or phone number so the organizer can send final details.";
  if (!chaperone && !data.getAll("kidName").some((n) => String(n).trim())) e.kids = "Add the first name of at least one kid who's coming.";
  if (data.get("adult") !== "yes") e.adult = "Tick the box to confirm you're a parent or another adult.";
  return e;
}
