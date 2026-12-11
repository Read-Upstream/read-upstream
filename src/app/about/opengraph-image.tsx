import { ogImage, OG_SIZE, OG_TYPE } from "@/lib/og";

export const alt = "About Read Upstream";
export const size = OG_SIZE;
export const contentType = OG_TYPE;

export default function Image() {
  return ogImage({
    eyebrow: "About",
    title: "Put the phone down and pick up a book",
    subtitle: "A free program of the 21st Century Parenting Foundation. No ads, nothing to sell.",
  });
}
