import { notFound, redirect } from "next/navigation";
import { chapterByShortName, getChapter } from "@/lib/db";
import { meetingToRate } from "@/lib/club-links";

export const dynamic = "force-dynamic";

/** The printed "Rate our latest book" QR code: always opens the latest meeting's record. */
export default async function RateLatest({ params, searchParams }: PageProps<"/[short]/rate">) {
  const { short } = await params;
  const { k } = await searchParams;
  const raw = /^[a-z0-9-]{3,30}$/i.test(short) ? await chapterByShortName(short) : null;
  if (!raw) notFound();
  const c = await getChapter(raw.slug);
  const m = c ? meetingToRate(c.meetings) : null;
  const key = typeof k === "string" ? k : "";
  if (!m) redirect(`/c/${raw.slug}`);
  redirect(key ? `/c/${raw.slug}/m/${m.number}/record?k=${encodeURIComponent(key)}` : `/c/${raw.slug}/m/${m.number}`);
}
