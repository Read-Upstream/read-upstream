import { coverData, ogImage, OG_SIZE, OG_TYPE } from "@/lib/og";
import { getMarathon, MARATHONS } from "@/lib/marathons";
import { marathonCover } from "@/lib/marathon-events";

export const alt = "A Read Upstream read-a-thon plan";
export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const revalidate = 86400;

export function generateStaticParams() {
  return MARATHONS.map((m) => ({ id: m.id }));
}

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const m = getMarathon(id);
  if (!m) return ogImage({ eyebrow: "Read-a-thon", title: "Read a whole book aloud together" });
  return ogImage({
    eyebrow: "Read-a-thon",
    title: m.title,
    subtitle: m.tradition ? `${m.shelf === "Scripture" ? "" : "by "}${m.tradition}` : null,
    detail: "Read it aloud together, cover to cover. Free plan.",
    covers: [await coverData(await marathonCover(m).catch(() => null))],
  });
}
