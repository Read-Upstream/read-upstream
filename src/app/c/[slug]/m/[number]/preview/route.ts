import { getChapter } from "@/lib/db";
import { detailsFor } from "@/lib/meetings";
import { bookCover } from "@/lib/books";
import { AUDIENCE_LABEL } from "@/lib/clubs";
import { coverData, ogImage } from "@/lib/og";
import { meetingKeyMatches, meetingWhenText } from "@/lib/meeting-share";

/**
 * The preview picture for a meeting link a member shared: the club, the day and time, and the book with its cover.
 * Not an opengraph-image.tsx, which can't read the link's key; without the right key there is no picture here.
 */
export async function GET(req: Request, { params }: RouteContext<"/c/[slug]/m/[number]/preview">) {
  const { slug, number } = await params;
  const c = await getChapter(slug);
  const m = c?.meetings.find((x) => x.number === Number(number));
  if (!c || !m || !meetingKeyMatches(c, m, new URL(req.url).searchParams.get("s"))) return new Response("Not found", { status: 404 });
  const [details, cover] = await Promise.all([detailsFor([m.id]), coverData(bookCover(m.book_title, m.book_cover_url))]);
  const image = await ogImage({
    eyebrow: `Book club · ${AUDIENCE_LABEL[c.audience]}`,
    title: c.name,
    when: meetingWhenText(c, m, details[m.id].start_time),
    detail: m.book_title ?? "Book to be chosen",
    covers: [cover],
  });
  image.headers.set("Cache-Control", "public, max-age=300, s-maxage=300");
  return image;
}
