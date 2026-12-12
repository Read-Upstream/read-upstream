import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getEvent, getInvite, marathonCover, organizesEvent } from "@/lib/marathon-events";
import { shareMeta } from "@/lib/share";
import { eventMarathon } from "@/lib/book-marathon";
import { eventTitle } from "@/lib/marathon-event-types";
import { currentPerson } from "@/lib/members";
import { Breadcrumbs, eventsRoot } from "@/components/Breadcrumbs";
import { EventInviteView } from "./EventInviteView";
import { OrganizerBar } from "./OrganizerBar";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/read-a-thons/e/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const ev = await getEvent(slug);
  const m = ev && eventMarathon(ev.details);
  if (!ev || !m) return { title: "Read-a-thon invite" };
  const title = `${eventTitle(m.title)} · ${ev.details.group}`;
  const description = `You're invited to read ${m.title} aloud together, cover to cover. Say which dates work and who's coming.`;
  // The shared link previews with ./opengraph-image.tsx: the book's cover and the group, never the place or dates.
  return shareMeta({ path: `/read-a-thons/e/${ev.slug}`, title, description, robots: { index: false, follow: true } });
}

export default async function EventPage({ params, searchParams }: PageProps<"/read-a-thons/e/[slug]">) {
  const { slug } = await params;
  const saved = (await searchParams).saved === "1";
  const ev = await getInvite(slug);
  const m = ev && eventMarathon(ev.details);
  if (!ev || !m) notFound();
  const [cover, me, mine] = await Promise.all([marathonCover(m).catch(() => null), currentPerson(), organizesEvent(slug)]);
  // Signed in: a way back to My Account's My Events tab (Jordan, 11 Dec). Families without an account: back to Read-a-thons.
  const top = (
    <>
      <Breadcrumbs items={[me ? eventsRoot : { label: "Read-a-thons", href: "/read-a-thons" }, { label: eventTitle(m.title) }]} className="mb-6" />
      <OrganizerBar slug={ev.slug} saved={saved} mine={mine} />
    </>
  );
  return <EventInviteView ev={ev} m={m} cover={cover} top={top} />;
}
