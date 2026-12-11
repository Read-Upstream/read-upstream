"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { signOut } from "@/app/member-actions";
import { SectionLink } from "./NavLink";
import { useSignedIn, useWho } from "./Who";

export { useSignedIn };

/**
 * My Account's first tab: Organizer for organizers, My Book Clubs for everyone else. Straight there, not through
 * /me's redirect, which cost a second trip to the server (Jordan, 11 Dec: "as little wait as possible").
 */
export function myAccountHref(who: { organizer: boolean } | null) {
  return who ? (who.organizer ? "/organizer" : "/me/clubs") : "/me";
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
  const who = useWho();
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
      <SectionLink section="account" href={myAccountHref(who)} prefetch>My Account</SectionLink>
      <button type="button" disabled={pending} onClick={out} className="font-semibold text-fg hover:underline">
        {pending ? "Signing out…" : "Sign out"}
      </button>
    </>
  );
}
