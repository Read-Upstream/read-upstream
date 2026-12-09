"use client";

import { useActionState } from "react";
import { joinInterest, type InterestState } from "@/app/actions";

export function InterestForm({ defaultIntent = "join" }: { defaultIntent?: "join" | "start" }) {
  const [state, action, pending] = useActionState<InterestState, FormData>(joinInterest, {
    status: "idle",
    message: "",
  });

  if (state.status === "ok") {
    return (
      <div role="status" className="card p-5">
        <p className="serif text-subheading">You&rsquo;re on the list.</p>
        <p className="mt-1 text-fg-muted">{state.message}</p>
      </div>
    );
  }

  return (
    <form action={action} className="card space-y-4 p-5" noValidate>
      <fieldset>
        <legend className="label">I&rsquo;d like to</legend>
        <div className="grid grid-cols-2 gap-2">
          {[
            ["join", "Join a club"],
            ["start", "Start one"],
          ].map(([v, l]) => (
            <label key={v} className="flex min-h-12 cursor-pointer items-center gap-2 rounded-md border-[1.5px] border-line-strong bg-surface px-3 has-[:checked]:border-fg has-[:checked]:bg-page">
              <input type="radio" name="intent" value={v} defaultChecked={v === defaultIntent} className="size-4 accent-fg" />
              <span>{l}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="label">For</legend>
        <div className="grid grid-cols-3 gap-2">
          {[
            ["adults", "Adults"],
            ["kids", "Kids & family"],
            ["either", "Either"],
          ].map(([v, l]) => (
            <label key={v} className="flex min-h-12 cursor-pointer items-center gap-2 rounded-md border-[1.5px] border-line-strong bg-surface px-3 text-sm has-[:checked]:border-fg has-[:checked]:bg-page">
              <input type="radio" name="wants" value={v} defaultChecked={v === "either"} className="size-4 accent-fg" />
              <span>{l}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
        <div>
          <label htmlFor="zip" className="label">Zip code</label>
          <input id="zip" name="zip" inputMode="numeric" autoComplete="postal-code" pattern="\d{5}" maxLength={5} required className="field" />
        </div>
        <div>
          <label htmlFor="email" className="label">Email</label>
          <input id="email" name="email" type="email" autoComplete="email" required className="field" />
        </div>
      </div>
      <div aria-hidden="true" className="absolute -left-[9999px]">
        <label htmlFor="website">Leave this empty</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      {state.status === "error" && (
        <p role="alert" className="font-semibold text-fg">
          {state.message}
        </p>
      )}
      <button type="submit" disabled={pending} className="btn-primary w-full sm:w-auto">
        {pending ? "Saving…" : "Count me in"}
      </button>
      <p className="text-sm text-fg-muted">
        We pool sign-ups by area and email you when there are enough people near you. Your email is never shown or shared.
      </p>
    </form>
  );
}
