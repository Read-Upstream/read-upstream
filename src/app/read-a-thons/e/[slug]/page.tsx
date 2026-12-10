import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getEvent, marathonCover } from "@/lib/marathon-events";
import { SITE } from "@/lib/site";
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
  // The shared link previews with the book's cover (in texts, email and chat apps).
  const cover = await marathonCover(m).catch(() => null);
  const image = cover && /^https?:\/\//.test(cover) ? cover : cover ? `${SITE.url}${cover}` : null;
  return {
    title,
    description,
    robots: { index: false, follow: true },
    openGraph: { siteName: SITE.name, type: "website", title, description, ...(image ? { images: [{ url: image, alt: `${m.title} cover` }] } : {}) },
    twitter: { card: image ? "summary_large_image" : "summary", title, description, ...(image ? { images: [image] } : {}) },
  };
}

export default async function EventPage({ params }: PageProps<"/read-a-thons/e/[slug]">) {
  const { slug } = await params;
  const ev = await getEvent(slug);
  const m = ev && getMarathon(ev.details.marathonId);
  if (!ev || !m) notFound();
  const cover = await marathonCover(m).catch(() => null);
  return <EventInviteView ev={ev} m={m} cover={cover} top={<OrganizerBar slug={ev.slug} />} />;
}
