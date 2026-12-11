import { ogImage, OG_SIZE, OG_TYPE } from "@/lib/og";

export const alt = "What Read Upstream book clubs are reading";
export const size = OG_SIZE;
export const contentType = OG_TYPE;

export default function Image() {
  return ogImage({
    eyebrow: "Book clubs",
    title: "What clubs are reading",
    subtitle: "Every club's shelf, ratings and the questions their books raised.",
  });
}
