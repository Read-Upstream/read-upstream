import { Stars } from "./Stars";

export type PublicReview = { text: string; by: string | null; club: string; stars: number | null };

/** A member's take, as visitors see it on the meeting page and the book's page. */
export function ReviewQuote({ r }: { r: PublicReview }) {
  return (
    <figure>
      {r.stars ? <Stars value={r.stars} size={14} label={`${r.stars} out of 5`} /> : null}
      <blockquote className="serif mt-1 text-subheading leading-snug">&ldquo;{r.text}&rdquo;</blockquote>
      <figcaption className="mt-1 text-sm text-fg-muted">
        {r.by ? `${r.by}, ${r.club}` : `A member of ${r.club}`}
      </figcaption>
    </figure>
  );
}
