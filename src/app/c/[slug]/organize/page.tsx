import type { Metadata } from "next";
import { authorizeOrganizer } from "@/lib/db";
import { OrganizerGate } from "./OrganizerGate";
import { OrganizerClient } from "./OrganizerClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Organizer tools",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function OrganizePage({ params, searchParams }: PageProps<"/c/[slug]/organize">) {
  const { slug } = await params;
  const { k, setup } = await searchParams;
  const key = typeof k === "string" ? k : "";
  const view = key ? await authorizeOrganizer(slug, key) : null;

  if (!view) return <OrganizerGate slug={slug} tried={Boolean(key)} />;
  return <OrganizerClient slug={slug} orgKey={key} initial={view} startInSetup={setup === "1" || !view.setupDone} />;
}
