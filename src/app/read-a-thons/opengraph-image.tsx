import { ogImage, OG_SIZE, OG_TYPE } from "@/lib/og";

export const alt = "Read-a-thons on Read Upstream";
export const size = OG_SIZE;
export const contentType = OG_TYPE;

export default function Image() {
  return ogImage({
    eyebrow: "Read-a-thons",
    title: "Read a whole book aloud together",
    subtitle: "In a day or a weekend. Free plans with done-by times, a pacing calculator and invites.",
  });
}
