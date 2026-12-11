import { coverData, ogImage, OG_SIZE, OG_TYPE } from "@/lib/og";
import { bookCover } from "@/lib/books";
import { sized } from "@/lib/covers";

/** The homepage's share image, and every page's unless it has its own: a short headline, the mark and three
 *  famous covers. Kept to few words on purpose (Jordan, 11 Dec). */
export const alt = "Read Upstream: the easy way to start and run a book club. Free and open source.";
export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const revalidate = 86400;

export default async function Image() {
  const covers = await Promise.all(
    ["Don Quixote", "Animal Farm", "The Anxious Generation"].map((t) => {
      const u = bookCover(t);
      return coverData(u ? sized(u, "L") : null);
    }),
  );
  return ogImage({ title: "The easy way to start and run a book club", subtitle: "FREE and open source.", covers });
}
