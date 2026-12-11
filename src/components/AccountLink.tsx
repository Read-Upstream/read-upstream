"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { signOut } from "@/app/member-actions";
import { useSignedIn } from "./Who";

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
