import { notFound, redirect } from "next/navigation";
import { chapterByShortName } from "@/lib/db";

export const dynamic = "force-dynamic";

/** The printed "Join" QR code. The invite code stays in the link, so only people given it can join. */
export default async function JoinShort({ params, searchParams }: PageProps<"/[short]/join">) {
  const { short } = await params;
  const { i } = await searchParams;
  const raw = /^[a-z0-9-]{3,30}$/i.test(short) ? await chapterByShortName(short) : null;
  if (!raw) notFound();
  redirect(typeof i === "string" && i ? `/c/${raw.slug}/join?i=${encodeURIComponent(i)}` : `/c/${raw.slug}`);
}
