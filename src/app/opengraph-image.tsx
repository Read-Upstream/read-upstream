import { coverData, ogImage, OG_SIZE, OG_TYPE } from "@/lib/og";
import { bookCover } from "@/lib/books";
import { sized } from "@/lib/covers";

/** The homepage's share image, and every page's unless it has its own. */
export const alt = "Read Upstream: start a book club that swims against the current. Free forever.";
export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const revalidate = 86400;

export default async function Image() {
  const covers = await Promise.all(
    ["Charlotte's Web", "The Anxious Generation", "The New Dark Ages"].map((t) => {
      const u = bookCover(t);
      return coverData(u ? sized(u, "L") : null);
    }),
  );
  return ogImage({
    eyebrow: "Free for every book club",
    title: "Start a book club that swims against the current",
    subtitle: "Good books, a simple format, and a record of what you read together.",
    covers,
  });
}
