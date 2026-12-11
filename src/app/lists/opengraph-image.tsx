import { ogImage, OG_SIZE, OG_TYPE } from "@/lib/og";

export const alt = "Best-book lists on Read Upstream";
export const size = OG_SIZE;
export const contentType = OG_TYPE;

export default function Image() {
  return ogImage({
    eyebrow: "Book lists",
    title: "The best-book lists, side by side",
    subtitle: "Turn trusted lists on and off and see which books they agree on.",
  });
}
