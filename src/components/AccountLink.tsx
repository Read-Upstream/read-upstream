"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

/** "My clubs" when signed in, otherwise "Sign in". Reads a non-secret flag cookie. */
export function AccountLink() {
  const signedIn = useSyncExternalStore(
    () => () => {},
    () => document.cookie.split("; ").includes("ru_in=1"),
    () => false,
  );
  return (
    <Link href={signedIn ? "/me" : "/signin"} className="text-ink hover:underline">
      {signedIn ? "My clubs" : "Sign in"}
    </Link>
  );
}
