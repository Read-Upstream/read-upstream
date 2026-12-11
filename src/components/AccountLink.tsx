"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSyncExternalStore, useTransition } from "react";
import { signOut } from "@/app/member-actions";
import { SectionLink } from "./NavLink";

const subscribe = () => () => {};

/** Signed in, from a non-secret flag cookie, so static pages can show My Account instead of Sign in. */
export function useSignedIn() {
  return useSyncExternalStore(
    subscribe,
    () => document.cookie.split("; ").includes("ru_in=1"),
    () => false,
  );
}

/** Signs out and goes home. */
export function useSignOut() {
  const [pending, start] = useTransition();
  const router = useRouter();
  const run = () =>
    start(async () => {
      await signOut();
      router.push("/");
      router.refresh();
    });
  return [pending, run] as const;
}

/** Signed out: Sign up and Sign in. Signed in: My Account and Sign out. On computers and tablets; phones use MobileMenu. */
export function AccountLink() {
  const signedIn = useSignedIn();
  const [pending, out] = useSignOut();
  if (!signedIn)
    return (
      <>
        <Link href="/signup" className="text-fg hover:underline">Sign up</Link>
        <Link href="/signin" className="text-fg hover:underline">Sign in</Link>
      </>
    );
  return (
    <>
      <SectionLink section="account" href="/me">My Account</SectionLink>
      <button type="button" disabled={pending} onClick={out} className="font-semibold text-fg hover:underline">
        {pending ? "Signing out…" : "Sign out"}
      </button>
    </>
  );
}
