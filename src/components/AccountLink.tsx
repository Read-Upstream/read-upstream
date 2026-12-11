"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSyncExternalStore, useTransition } from "react";
import { signOut } from "@/app/member-actions";
import { NavLink } from "./NavLink";

const subscribe = () => () => {};

/** Signed out: Sign up and Sign in. Signed in: My Events and Sign out. Reads a non-secret flag cookie. */
export function AccountLink() {
  const signedIn = useSyncExternalStore(
    subscribe,
    () => document.cookie.split("; ").includes("ru_in=1"),
    () => false,
  );
  const [pending, start] = useTransition();
  const router = useRouter();
  if (!signedIn)
    return (
      <>
        <Link href="/signup" className="hidden text-fg hover:underline sm:inline">Sign up</Link>
        <Link href="/signin" className="text-fg hover:underline">Sign in</Link>
      </>
    );
  return (
    <>
      <NavLink href="/me">My Events</NavLink>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            await signOut();
            router.push("/");
            router.refresh();
          })
        }
        className="hidden font-semibold text-fg hover:underline sm:inline"
      >
        {pending ? "Signing out…" : "Sign out"}
      </button>
    </>
  );
}
