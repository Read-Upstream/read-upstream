import { coverData, ogImage, OG_SIZE, OG_TYPE } from "@/lib/og";
import { bookBySlug, coverFor, type Book } from "@/lib/books";
import { getPoll } from "@/lib/book-polls";

export const alt = "Vote on the next book for a book club";
export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const revalidate = 60;

/** None built ahead: each is drawn on its first share, then served from cache. */
export async function generateStaticParams() {
  return [];
}

/** A vote link is shared as the bare link (Jordan, 12 Dec), so its preview shows the question and the books to pick from. */
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = await getPoll(id).catch(() => null);
  const books = (p?.poll.slugs ?? []).map((s) => bookBySlug(s)).filter((b): b is Book => !!b);
  const covers = await Promise.all(books.slice(0, 3).map((b) => coverData(coverFor(b, "L"))));
  return ogImage({
    eyebrow: "Vote on our next book",
    title: p?.poll.title ?? "Which book should we read?",
    subtitle: books.length ? `${books.length} books to choose from` : null,
    detail: "Tap the one you want to read",
    covers,
  });
}
