import { coverData, ogImage, OG_SIZE, OG_TYPE } from "@/lib/og";
import { getMarathon } from "@/lib/marathons";
import { getEvent, marathonCover } from "@/lib/marathon-events";

export const alt = "You're invited to a read-a-thon";
export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const revalidate = 60;

/** None built ahead: each is drawn on its first share, then served from cache. */
export async function generateStaticParams() {
  return [];
}

/** An invite's share image: the group and the book. Never the place, address, dates or times. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const ev = await getEvent(slug).catch(() => null);
  const m = ev && getMarathon(ev.details.marathonId);
  if (!ev || !m) return ogImage({ eyebrow: "Read-a-thon invite", title: "You're invited to a read-a-thon" });
  return ogImage({
    eyebrow: "You're invited · Read-a-thon",
    title: m.title,
    subtitle: ev.details.group,
    detail: "Say which dates work and who's coming",
    covers: [await coverData(await marathonCover(m).catch(() => null))],
  });
}
