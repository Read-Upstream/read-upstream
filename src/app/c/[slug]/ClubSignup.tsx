"use client";

import { useActionState } from "react";
import { signUpForClub, type SignupState } from "@/app/club-actions";

/** Open sign-up: leave your email to hear when the club starts, or to be invited. */
export function ClubSignup({ slug, clubName, starts }: { slug: string; clubName: string; starts: string | null }) {
  const [state, action, pending] = useActionState<SignupState, FormData>(signUpForClub.bind(null, slug), { status: "idle", message: "" });

  return (
    <section id="sign-up" className="card mt-8 scroll-mt-20 border-accent p-5" aria-labelledby="signup-h">
      <h2 id="signup-h" className="text-heading">{starts ? `Starting ${starts}. Sign up` : "Sign up"}</h2>
      {state.status === "ok" ? (
        <p role="status" className="mt-2">
          <span className="font-semibold">{state.message}</span> The organizer of {clubName} will email you with the details and an
          invite to join.
        </p>
      ) : (
        <form action={action} className="mt-3 space-y-4" noValidate>
          <p className="text-fg-muted">
            Leave your email and the organizer will send you the details and an invite to join. Your email is only shared with
            the organizer.
          </p>
          <div className="grid gap-4 @xl:grid-cols-[1fr_1.4fr]">
            <div>
              <label htmlFor="su-name" className="label">Name <span className="font-normal text-fg-muted">(optional)</span></label>
              <input id="su-name" name="name" autoComplete="name" maxLength={80} className="field" />
            </div>
            <div>
              <label htmlFor="su-email" className="label">Email</label>
              <input id="su-email" name="email" type="email" autoComplete="email" required maxLength={254} className="field" />
            </div>
          </div>
          <div aria-hidden="true" className="absolute -left-[9999px]">
            <label htmlFor="su-website">Leave this empty</label>
            <input id="su-website" name="website" tabIndex={-1} autoComplete="off" />
          </div>
          {state.status === "error" && <p role="alert" className="font-semibold">{state.message}</p>}
          <button type="submit" disabled={pending} className="btn-primary">{pending ? "Signing you up…" : "Sign up"}</button>
        </form>
      )}
    </section>
  );
}
