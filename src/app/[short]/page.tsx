import { notFound, permanentRedirect } from "next/navigation";
import { chapterByShortName } from "@/lib/db";

export const dynamic = "force-dynamic";

/** readupstream.org/<club> goes to the club's page. */
export default async function ShortAddress({ params }: PageProps<"/[short]">) {
  const { short } = await params;
  if (!/^[a-z0-9-]{3,30}$/i.test(short)) notFound();
  const c = await chapterByShortName(short);
  if (!c) notFound();
  permanentRedirect(`/c/${c.slug}`);
}
