"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn, signUp, type AuthState } from "@/app/member-actions";

/** Sign up or sign in. A plain submit handler so an error never clears what was typed. */
export function AuthForm({
  mode,
  next,
  kidsNote = false,
  otherHref,
}: {
  mode: "signin" | "signup";
  next: string;
  kidsNote?: boolean;
  /** Where "Sign in" / "Create an account" goes. Default: the other page, coming back to `next`. */
  otherHref?: string;
}) {
  const [state, setState] = useState<AuthState>({ status: "idle", message: "" });
  const [pending, start] = useTransition();
  const router = useRouter();
  const err = state.status === "error" ? state : null;
  const other = mode === "signup" ? "/signin" : "/signup";

  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        start(async () => {
          const r = await (mode === "signup" ? signUp : signIn)(state, data);
          setState(r);
          if (r.status === "ok") {
            const to = r.next ?? "/me";
            // "Add to calendar" is a redirect to Google, not a page: load it for real.
            if (/\/calendar(\?|$)/.test(to)) return window.location.assign(to);
            router.push(to);
            router.refresh();
          }
        });
      }}
    >
      <input type="hidden" name="next" value={next} />
      {mode === "signup" && (
        <div>
          <label htmlFor="name" className="label">Your name</label>
          <input id="name" name="name" autoComplete="name" maxLength={80} className="field" />
          <p className="mt-1 text-sm text-fg-muted">Members of your clubs see this. First name is fine.</p>
          {err?.field === "name" && <p role="alert" className="mt-1 font-semibold">{err.message}</p>}
        </div>
      )}
      <div>
        <label htmlFor="email" className="label">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" maxLength={254} className="field" />
        {err?.field === "email" && <p role="alert" className="mt-1 font-semibold">{err.message}</p>}
      </div>
      <div>
        <label htmlFor="password" className="label">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete={mode === "signup" ? "new-password" : "current-password"}
          minLength={8}
          className="field"
        />
        {mode === "signup" && <p className="mt-1 text-sm text-fg-muted">At least 8 characters.</p>}
        {err?.field === "password" && <p role="alert" className="mt-1 font-semibold">{err.message}</p>}
      </div>
      {mode === "signup" && (
        <div>
          <label className="flex cursor-pointer items-start gap-3">
            <input type="checkbox" name="adult" value="yes" className="check mt-1" />
            <span>
              I&rsquo;m 18 or older.
              {kidsNote && <span className="text-fg-muted"> In kids&rsquo; clubs, parents join for their family.</span>}
            </span>
          </label>
          {err?.field === "adult" && <p role="alert" className="mt-1 font-semibold">{err.message}</p>}
        </div>
      )}
      <div aria-hidden="true" className="absolute -left-[9999px]">
        <label htmlFor="website">Leave this empty</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      {err && !err.field && <p role="alert" className="font-semibold">{err.message}</p>}
      <button disabled={pending || state.status === "ok"} className="btn-primary w-full">
        {pending || state.status === "ok" ? "One moment…" : mode === "signup" ? "Create account" : "Sign in"}
      </button>
      <p className="text-center text-sm">
        {mode === "signup" ? "Already have an account? " : "New here? "}
        <Link href={otherHref ?? `${other}?next=${encodeURIComponent(next)}`} className="link">
          {mode === "signup" ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </form>
  );
}
