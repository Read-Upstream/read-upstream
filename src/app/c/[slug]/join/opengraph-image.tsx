import { OG_SIZE, OG_TYPE } from "@/lib/og";
import ClubImage from "../opengraph-image";

export const alt = "An invite to a Read Upstream book club";
export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const revalidate = 60;

/** None built ahead: each is drawn on its first share, then served from cache. */
export async function generateStaticParams() {
  return [];
}

/**
 * An invite link previews with its club's own picture (name, who it's for, city, covers), the same one the club page
 * uses. Invites are shared as the bare link (Jordan, 12 Dec), so this picture is what people see.
 */
export default function Image(props: { params: Promise<{ slug: string }> }) {
  return ClubImage(props);
}
