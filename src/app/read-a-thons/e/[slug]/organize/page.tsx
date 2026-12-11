import type { Metadata } from "next";
import { claimEvent, organizerEvent, popularCovers } from "@/lib/marathon-events";
import { currentPerson } from "@/lib/members";
import { eventMarathon } from "@/lib/book-marathon";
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
  // The private link, or being signed in as the account that organizes it.
  const ev = await organizerEvent(slug, key);
  const me = ev && key ? await currentPerson() : null;
  if (me) await claimEvent(slug, key, me.id);
  if (!ev) {
    const who = await currentPerson();
    return <EventGate slug={slug} tried={Boolean(key)} signedInAs={who?.email ?? null} />;
  }
  const m = eventMarathon(ev.details)!;
  const covers = await popularCovers();
  return <EventOrganizer slug={slug} orgKey={key} initial={ev} bookTitle={m.title} isNew={isNew === "1"} startEditing={edit === "1"} covers={covers} />;
}
