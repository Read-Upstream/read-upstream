import { coverData, ogImage, OG_SIZE, OG_TYPE } from "@/lib/og";
import { getChapter } from "@/lib/db";
import { AUDIENCE_LABEL, publicClub, publicWhere } from "@/lib/clubs";
import { bookCover } from "@/lib/books";
import { todayISO } from "@/lib/dates";
import { monthLabel } from "@/lib/history";

export const alt = "A Read Upstream book club";
export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const revalidate = 60;

/** None built ahead: each is drawn on its first share, then served from cache. */
export async function generateStaticParams() {
  return [];
}

/**
 * A club's share image: its name, who it's for and its city, with the covers it's reading. Built from
 * publicClub(), so no venue, address, schedule or meeting time can reach it; the next meeting shows as
 * its month only (Jordan, 10 Dec: month and city, nothing more).
 */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const raw = await getChapter(slug).catch(() => null);
  if (!raw) return ogImage({ eyebrow: "Book club", title: "A Read Upstream book club" });
  const c = publicClub(raw);
  const today = todayISO();
  const next = c.meetings.find((m) => m.date >= today && m.book_title);
  const recent = [...c.meetings].filter((m) => m.book_title).sort((a, b) => b.date.localeCompare(a.date));
  const shown = [...(next ? [next] : []), ...recent.filter((m) => m !== next)].slice(0, 3).reverse();
  const covers = await Promise.all(shown.map((m) => coverData(bookCover(m.book_title, m.book_cover_url))));
  const where = publicWhere(c);
  return ogImage({
    eyebrow: `Book club · ${AUDIENCE_LABEL[c.audience]}`,
    title: c.name,
    subtitle: where,
    detail: next?.book_title ? `Next: ${next.book_title}${next.date_precision === "month" ? `, ${monthLabel(next.date)}` : ""}` : null,
    covers,
  });
}
