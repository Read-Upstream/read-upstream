import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { claimEvent, organizerEvent, popularCovers } from "@/lib/marathon-events";
import { currentPerson } from "@/lib/members";
import { eventMarathon } from "@/lib/book-marathon";
import { trackMarathonDates } from "@/lib/connections";
import { wayBack } from "@/lib/app-return";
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
  const query = await searchParams;
  const { k, new: isNew, edit } = query;
  const key = typeof k === "string" ? k : "";
  // An old private link opened while signed in ties the read-a-thon to that account, if nobody has it yet.
  const me = key ? await currentPerson() : null;
  if (me) {
    await claimEvent(slug, key, me.id);
    trackMarathonDates(slug);
  }
  // The private link, or being signed in as the account that organizes it.
  const ev = await organizerEvent(slug, key);
  if (!ev) {
    const who = await currentPerson();
    return <EventGate slug={slug} tried={Boolean(key)} signedInAs={who?.email ?? null} />;
  }
  // On the account now: drop the key from the address, as clubs do (Jordan, 12 Dec: "I'm already signed into my account").
  if (key && ev.onMyAccount) {
    const q = new URLSearchParams();
    if (isNew === "1") q.set("new", "1");
    if (edit === "1") q.set("edit", "1");
    for (const p of ["client_id", "redirect_uri", "state"]) if (typeof query[p] === "string") q.set(p, query[p]);
    redirect(`/read-a-thons/e/${slug}/organize${q.size ? `?${q}` : ""}`);
  }
  const m = eventMarathon(ev.details)!;
  const covers = await popularCovers();
  return <EventOrganizer slug={slug} orgKey={key} initial={ev} bookTitle={m.title} isNew={isNew === "1"} startEditing={edit === "1"} covers={covers} back={await wayBack(query, { read_a_thon: slug })} />;
}
