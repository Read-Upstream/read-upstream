import type { Metadata } from "next";
import { authorizeOrganizer } from "@/lib/db";
import { organizerAccess, withExtras } from "@/lib/organizer";
import { addMember, currentPerson } from "@/lib/members";
import { OrganizerGate } from "./OrganizerGate";
import { OrganizerClient } from "./OrganizerClient";

export const dynamic = "force-dynamic";
// Reading a long pasted history and matching every title can take most of a minute.
export const maxDuration = 120;
export const metadata: Metadata = {
  title: "Edit club",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function OrganizePage({ params, searchParams }: PageProps<"/c/[slug]/organize">) {
  const { slug } = await params;
  const { k, setup } = await searchParams;
  const key = typeof k === "string" ? k : "";
  const me = await currentPerson();

  // Signed in and holding the organizer link: tie the club to this account.
  const byKey = key ? await authorizeOrganizer(slug, key) : null;
  if (byKey && me) await addMember(byKey.chapter.id, me.id, "organizer");

  const view = byKey ?? (await organizerAccess(slug, ""));
  if (!view) return <OrganizerGate slug={slug} tried={Boolean(key)} signedIn={Boolean(me)} />;
  const data = await withExtras(view);
  return <OrganizerClient slug={slug} orgKey={byKey ? key : ""} initial={data} startInSetup={setup === "1" || !view.setupDone} />;
}
