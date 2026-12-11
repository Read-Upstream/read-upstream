import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getEvent, marathonCover } from "@/lib/marathon-events";
import { shareMeta } from "@/lib/share";
import { getMarathon } from "@/lib/marathons";
import { EventInviteView } from "./EventInviteView";
import { OrganizerBar } from "./OrganizerBar";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/read-a-thons/e/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const ev = await getEvent(slug);
  const m = ev && getMarathon(ev.details.marathonId);
  if (!ev || !m) return { title: "Read-a-thon invite" };
  const title = `${ev.details.group}: ${m.title} read-a-thon`;
  const description = `You're invited to read ${m.title} aloud together, cover to cover. Say which dates work and who's coming.`;
  // The shared link previews with ./opengraph-image.tsx: the book's cover and the group, never the place or dates.
  return shareMeta({ path: `/read-a-thons/e/${ev.slug}`, title, description, robots: { index: false, follow: true } });
}

export default async function EventPage({ params, searchParams }: PageProps<"/read-a-thons/e/[slug]">) {
  const { slug } = await params;
  const saved = (await searchParams).saved === "1";
  const ev = await getEvent(slug);
  const m = ev && getMarathon(ev.details.marathonId);
  if (!ev || !m) notFound();
  const cover = await marathonCover(m).catch(() => null);
  return <EventInviteView ev={ev} m={m} cover={cover} top={<OrganizerBar slug={ev.slug} saved={saved} />} />;
}
