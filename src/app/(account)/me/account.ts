import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { clubsOf, currentPerson } from "@/lib/members";
import type { MyClub } from "@/lib/members";

/** The signed-in person and their clubs, loaded once per request for the My Account layout and its tabs. */
export const myAccount = cache(async () => {
  const me = await currentPerson();
  if (!me) return null;
  const clubs = await clubsOf(me.id);
  return { me, clubs, organizer: clubs.some((c) => c.role === "organizer") };
});

/** As myAccount, but signed-out visitors go to sign in and come back to `path`. */
export async function requireAccount(path: string) {
  const a = await myAccount();
  if (!a) redirect(`/signin?next=${encodeURIComponent(path)}`);
  return a;
}

/** Organizers' clubs first, then the rest, each group in the order joined. */
export function byRole(clubs: MyClub[]) {
  return [...clubs].sort((a, b) => (a.role === b.role ? 0 : a.role === "organizer" ? -1 : 1));
}

/** The club a tab shows: the one in ?club= if it's one of `clubs`, else the first. */
export function pickClub<T extends { slug: string }>(clubs: T[], slug: string | string[] | undefined): T | null {
  return clubs.find((c) => c.slug === slug) ?? clubs[0] ?? null;
}
