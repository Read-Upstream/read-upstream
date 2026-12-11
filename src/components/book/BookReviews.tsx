import Link from "next/link";
import { Stars } from "@/components/Stars";
import { formatDate } from "@/lib/dates";
import type { BookReview } from "@/lib/book-page";

/**
 * Members' reviews and star ratings of one book, from every club: the club, the reviewer's first name
 * (or "A member" when they chose to show it without their name) and the date. Only what members chose
 * to show everyone; member-only reviews never reach this list.
 */
export function ReviewList({ reviews }: { reviews: BookReview[] }) {
  return (
    <ul className="divide-y divide-line border-y border-line">
      {reviews.map((r, i) => (
        <li key={i} className="py-4">
          {r.stars ? <Stars value={r.stars} size={16} label={`${r.stars} out of 5`} /> : null}
          {r.text && <blockquote className="serif mt-1 max-w-reading text-lg leading-snug">&ldquo;{r.text}&rdquo;</blockquote>}
          <p className="mt-1 text-sm text-fg-muted">
            <span className="font-semibold text-fg">{r.by ?? "A member"}</span>
            {" · "}
            {r.clubHref ? <Link href={r.clubHref} className="link">{r.club}</Link> : r.club}
            {" · "}
            <time dateTime={r.at.slice(0, 10)}>{formatDate(r.at.slice(0, 10), { weekday: false })}</time>
          </p>
        </li>
      ))}
    </ul>
  );
}
