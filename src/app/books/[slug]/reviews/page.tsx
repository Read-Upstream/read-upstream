import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { bookBySlug, bookHref, type Book } from "@/lib/books";
import { bookReviewsFor, clubRecordsFor, REVIEWS_ON_BOOK_PAGE } from "@/lib/book-page";
import { clubBookBySlug, clubBookRow } from "@/lib/club-books";
import { ReviewList } from "@/components/book/BookReviews";
import { Breadcrumbs } from "@/components/Breadcrumbs";

// The same for every visitor, like the book page: cached, and refreshed at most once a minute.
export const revalidate = 60;

export async function generateStaticParams() {
  return [];
}

async function load(slug: string): Promise<Book | null> {
  const b = bookBySlug(slug);
  if (b) return b;
  const c = await clubBookBySlug(slug).catch(() => null);
  return c ? clubBookRow(c, 0) : null;
}

export async function generateMetadata({ params }: PageProps<"/books/[slug]/reviews">): Promise<Metadata> {
  const { slug } = await params;
  const b = await load(slug);
  return b ? { title: `Reviews and ratings: ${b.t}`, robots: { index: false } } : {};
}

/** Every review of one book. It exists only once the book has more than the book page shows. */
export default async function BookReviewsPage({ params }: PageProps<"/books/[slug]/reviews">) {
  const { slug } = await params;
  const b = await load(slug);
  if (!b) notFound();
  const reviews = await bookReviewsFor(await clubRecordsFor(b));
  if (reviews.length <= REVIEWS_ON_BOOK_PAGE) notFound();
  return (
    <div className="page py-10">
      <Breadcrumbs items={[{ label: "Books", href: "/books" }, { label: b.t, href: bookHref(b) }, { label: "Reviews and ratings" }]} />
      <h1 className="mt-3 text-title">Reviews and ratings</h1>
      <p className="mt-2 text-lg text-fg-muted">
        {b.t}{b.a ? ` · ${b.a}` : ""} · {reviews.length} from book club members, newest first
      </p>
      <div className="mt-8">
        <ReviewList reviews={reviews} />
      </div>
      <Link href={bookHref(b)} className="btn-secondary mt-8">Back to the book</Link>
    </div>
  );
}
