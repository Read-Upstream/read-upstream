import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getEvent } from "@/lib/marathon-events";
import { getMarathon } from "@/lib/marathons";
import { EventInviteView } from "./EventInviteView";
import { OrganizerBar } from "./OrganizerBar";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/read-a-thons/e/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const ev = await getEvent(slug);
  const m = ev && getMarathon(ev.details.marathonId);
  if (!ev || !m) return { title: "Read-a-thon invite" };
  return {
    title: `${ev.details.group}: ${m.title} read-a-thon`,
    description: `You're invited to read ${m.title} aloud together, cover to cover. Say which dates work and who's coming.`,
    robots: { index: false, follow: true },
  };
}

export default async function EventPage({ params }: PageProps<"/read-a-thons/e/[slug]">) {
  const { slug } = await params;
  const ev = await getEvent(slug);
  const m = ev && getMarathon(ev.details.marathonId);
  if (!ev || !m) notFound();
  return <EventInviteView ev={ev} m={m} top={<OrganizerBar slug={ev.slug} />} />;
}
