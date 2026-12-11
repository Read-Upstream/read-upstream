import { coverData, ogImage, OG_SIZE, OG_TYPE } from "@/lib/og";
import { shelfBySlug } from "@/lib/themes";
import { coverFor } from "@/lib/books";

export const alt = "A shelf of books for book clubs on Read Upstream";
export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const revalidate = 86400;

/** None built ahead: each is drawn on its first share, then served from cache. */
export async function generateStaticParams() {
  return [];
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = shelfBySlug(slug);
  if (!s) return ogImage({ eyebrow: "Books for book clubs", title: "Books for book clubs" });
  const top = s.books.filter((b) => coverFor(b)).slice(0, 3).reverse();
  return ogImage({
    eyebrow: "Books for book clubs",
    title: s.name,
    subtitle: `${s.books.length} books from trusted best-book lists`,
    covers: await Promise.all(top.map((b) => coverData(coverFor(b, "L")))),
  });
}
