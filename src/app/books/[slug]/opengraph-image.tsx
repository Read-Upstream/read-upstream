import { coverData, ogImage, OG_SIZE, OG_TYPE } from "@/lib/og";
import { bookBySlug, coverFor, LISTS } from "@/lib/books";
import { clubBookBySlug } from "@/lib/club-books";

export const alt = "A book on Read Upstream, with its cover";
export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const revalidate = 60;

/** None built ahead: each is drawn on its first share, then served from cache. */
export async function generateStaticParams() {
  return [];
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const b = bookBySlug(slug);
  if (b) {
    return ogImage({
      eyebrow: "For book clubs",
      title: b.t,
      subtitle: `by ${b.a}`,
      detail: b.l.length > 1 ? `On ${b.l.length} of ${LISTS.length} best-book lists` : "Discussion questions, length and what clubs thought",
      covers: [await coverData(coverFor(b, "L"))],
    });
  }
  const c = await clubBookBySlug(slug).catch(() => null);
  return ogImage({
    eyebrow: "For book clubs",
    title: c?.t ?? "A book for your club",
    subtitle: c?.a ? `by ${c.a}` : null,
    detail: c ? "Added by a book club. What clubs thought" : null,
    covers: [await coverData(c?.cover)],
  });
}
