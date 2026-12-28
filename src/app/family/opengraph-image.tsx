import { ogImage, OG_SIZE, OG_TYPE } from "@/lib/og";

export const alt = "Raise a reading family with Read Upstream.";
export const size = OG_SIZE;
export const contentType = OG_TYPE;

export default function Image() {
  return ogImage({
    eyebrow: "Read Upstream",
    title: "Raise a reading family",
    subtitle: "A family app for your kids’ reading at home. Book clubs and read-a-thons with other families here.",
  });
}
