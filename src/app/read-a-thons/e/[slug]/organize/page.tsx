import type { Metadata } from "next";
import { organizerEvent } from "@/lib/marathon-events";
import { getMarathon } from "@/lib/marathons";
import { EventGate } from "./EventGate";
import { EventOrganizer } from "./EventOrganizer";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Read-a-thon organizer",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function EventOrganizePage({ params, searchParams }: PageProps<"/read-a-thons/e/[slug]/organize">) {
  const { slug } = await params;
  const { k, new: isNew, edit } = await searchParams;
  const key = typeof k === "string" ? k : "";
  const ev = key ? await organizerEvent(slug, key) : null;
  if (!ev) return <EventGate slug={slug} tried={Boolean(key)} />;
  const m = getMarathon(ev.details.marathonId)!;
  return <EventOrganizer slug={slug} orgKey={key} initial={ev} bookTitle={m.title} isNew={isNew === "1"} startEditing={edit === "1"} />;
}
