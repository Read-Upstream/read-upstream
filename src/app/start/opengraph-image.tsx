import { ogImage, OG_SIZE, OG_TYPE } from "@/lib/og";

export const alt = "Start a book club on Read Upstream. Free forever.";
export const size = OG_SIZE;
export const contentType = OG_TYPE;

export default function Image() {
  return ogImage({
    eyebrow: "Start a book club",
    title: "Start a book club with your community",
    subtitle: "A page for your club, good books, a simple format and a record of every meeting. Free.",
  });
}
