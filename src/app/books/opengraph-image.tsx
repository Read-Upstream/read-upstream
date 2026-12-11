import { ogImage, OG_SIZE, OG_TYPE } from "@/lib/og";

export const alt = "Books for book clubs on Read Upstream";
export const size = OG_SIZE;
export const contentType = OG_TYPE;

export default function Image() {
  return ogImage({
    eyebrow: "Books for book clubs",
    title: "Find your club's next book",
    subtitle: "Every book on the best-book lists: how long, how hard, questions and what clubs thought.",
  });
}
