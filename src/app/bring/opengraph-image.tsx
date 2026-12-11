import { ogImage, OG_SIZE, OG_TYPE } from "@/lib/og";

export const alt = "Bring your book club to Read Upstream";
export const size = OG_SIZE;
export const contentType = OG_TYPE;

export default function Image() {
  return ogImage({
    eyebrow: "Bring your book club",
    title: "Your club isn't the only one reading upstream",
    subtitle: "Join a network of book clubs led by parents, with free tools to run your club.",
  });
}
