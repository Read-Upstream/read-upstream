"use client";
import { useState } from "react";
import type { CoverShape } from "@/lib/covers";
import { coverSrc } from "@/lib/cover-src";
import { ReadCountBadge, useReadCount } from "@/components/ReadCount";

/** Frame for each cover shape. Most books are 2:3; board and picture books are often square or wide. */
const FRAME: Record<CoverShape, string> = {
  portrait: "aspect-[2/3]",
  square: "aspect-square",
  landscape: "aspect-[4/3]",
};

function shapeFrom(w: number, h: number): CoverShape {
  const r = w / h;
  return r >= 1.15 ? "landscape" : r >= 0.85 ? "square" : "portrait";
}

/**
 * A book cover, falling back to a typographic cover (title and author on ink). The frame follows the book's
 * shape: pass `shape` when it is known (src/data/book-covers.json measures it), otherwise it is read from the
 * picture once it loads, so a wide book like The Very Hungry Caterpillar is never cropped into a tall frame.
 *
 * Size a cover by width only (`className="w-14"`): the fallback's words scale with it, so never pass a text size.
 * In a row or grid of books, put covers in <CoverBox> so every cover sits on the same line and the text under it is level.
 *
 * Every cover carries the read-count badge on its top right once Read Upstream clubs or read-a-thons have read
 * the book (src/components/ReadCount.tsx). `badge={false}` leaves it off.
 */
export function Cover({
  src,
  title,
  author,
  className = "w-16",
  natural = false,
  credit,
  shape,
  badge = true,
}: {
  src?: string | null;
  title: string;
  author?: string | null;
  className?: string;
  /** Keep the image's own shape (e.g. wide picture books) instead of a frame. Size it by height. */
  natural?: boolean;
  /** Licence credit for an openly licensed picture (Wikimedia Commons), shown on hover; all are listed on /books/cover-credits. */
  credit?: string | null;
  /** The book's shape, when known; otherwise measured from the picture. */
  shape?: CoverShape;
  /** The read-count badge on the top right. */
  badge?: boolean;
}) {
  const reads = useReadCount(title);
  const n = badge ? reads : 0;
  const [failed, setFailed] = useState(false);
  const [seen, setSeen] = useState<CoverShape | null>(null);
  const frame = FRAME[shape ?? seen ?? "portrait"];
  if (src && !failed) {
    const img = (
      <img
        src={coverSrc(src)}
        alt=""
        title={credit ?? undefined}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        onLoad={(e) => {
          const img = e.target as HTMLImageElement;
          // Open Library returns a 1x1 image when it has no cover
          if (img.naturalWidth < 5) setFailed(true);
          else if (!shape) setSeen(shapeFrom(img.naturalWidth, img.naturalHeight));
        }}
        className={`${natural ? className : "w-full"} ${natural ? "w-auto max-w-none" : `${frame} h-auto object-cover`} shrink-0 self-start rounded-sm bg-line shadow-sm`}
      />
    );
    if (natural) return img;
    // The box takes the cover's size so the badge can sit on it and scale with it.
    return (
      <div className={`${className} @container relative shrink-0 self-start rounded-sm`}>
        {img}
        <ReadCountBadge n={n} />
      </div>
    );
  }
  // The typographic cover scales its words with its own width (cqw), so a cover is sized by width alone.
  return (
    <div className={`${className} @container relative aspect-[2/3] shrink-0 self-start overflow-hidden band rounded-sm shadow-sm`}>
      <div aria-hidden="true" className="flex size-full flex-col justify-between p-[8cqw]">
        <span className={`serif line-clamp-5 block w-full text-[12cqw] leading-tight break-words text-on-band ${n ? "pr-[20cqw]" : ""}`}>{title}</span>
        <span className="line-clamp-2 block w-full text-[8.5cqw] leading-tight">{author}</span>
      </div>
      <ReadCountBadge n={n} />
    </div>
  );
}
