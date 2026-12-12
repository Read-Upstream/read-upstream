import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { organizerAccess } from "@/lib/organizer";
import { addMember, currentPerson } from "@/lib/members";
import { authorizeOrganizer, rawChapter } from "@/lib/db";
import { OrganizerGate } from "../organize/OrganizerGate";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Club dashboard",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/**
 * Every club's dashboard is on My Account › Organizer Dashboard (Jordan, 11 Dec), and organizers get in by signing
 * in (Jordan, 12 Dec). This address stays so old links keep working: it sends organizers there, ties a club to the
 * account when an old organizer link is opened signed in, and asks everyone else to sign in.
 */
export default async function DashboardPage({ params, searchParams }: PageProps<"/c/[slug]/dashboard">) {
  const { slug } = await params;
  const { k } = await searchParams;
  const key = typeof k === "string" ? k : "";
  if (!(await rawChapter(slug))) notFound();
  const me = await currentPerson();
  const byKey = key ? await authorizeOrganizer(slug, key) : null;
  if (byKey && me) await addMember(byKey.chapter.id, me.id, "organizer");
  if (byKey && !me) return <OrganizerGate slug={slug} claim={`/c/${slug}/dashboard?k=${encodeURIComponent(key)}`} signedIn={false} />;
  if (byKey || (await organizerAccess(slug, ""))) redirect(`/organizer#org-${slug}`);
  return <OrganizerGate slug={slug} tried={Boolean(key)} signedIn={Boolean(me)} />;
}
