/**
 * Which books are for young children: picture books, early readers and the like. Grown-ups' clubs
 * (adults, parents, dads, moms) are never suggested these.
 *
 * Why this exists (Jordan, 10 Dec): "Where the Wild Things Are" showed up in the Dad Book Club's switch-up
 * picks. The old test was list-only: a book counted as a kids book when *every* list it is on is a kids'
 * list. Wild Things is also on Wikipedia's all-time bestsellers, a list for everyone, so it passed as a
 * grown-up book; its "fantasy" tag then put it in the club's sci-fi and fantasy slot. Most famous picture
 * books (The Very Hungry Caterpillar, Goodnight Moon, The Cat in the Hat) are on that list too.
 *
 * So the age test no longer leans on lists alone. Any one of these marks a book as for young children:
 *   - its category tags say picture book or early reader (every catalog book is tagged by hand),
 *   - it won the Caldecott Medal, which is only given to picture books,
 *   - the catalog flags it as a children's book (`k: true`).
 * `k: false` does not clear a book: that flag is wrong on some picture books (Barnyard Dance!).
 *
 * Pure (no imports) so `scripts/check_age_fit.mjs` can run it against the real catalog in `npm run lint`.
 */

export const YOUNG_TAGS = ["picture-books", "early-readers"] as const;
export const PICTURE_BOOK_LISTS = ["caldecott"] as const;

export type AgeFacts = { k?: boolean; l: readonly string[]; tags: readonly string[] };

/** A picture book or early reader: never for a grown-ups' club. */
export function isForYoungChildren(b: AgeFacts) {
  return (
    b.k === true ||
    b.l.some((id) => (PICTURE_BOOK_LISTS as readonly string[]).includes(id)) ||
    b.tags.some((t) => (YOUNG_TAGS as readonly string[]).includes(t))
  );
}
