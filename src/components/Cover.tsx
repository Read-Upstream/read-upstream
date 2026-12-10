"use client";
import { useState } from "react";
import type { CoverShape } from "@/lib/covers";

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
 */
export function Cover({
  src,
  title,
  author,
  className = "w-16 text-[9px]",
  natural = false,
  credit,
  shape,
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
}) {
  const [failed, setFailed] = useState(false);
  const [seen, setSeen] = useState<CoverShape | null>(null);
  const frame = FRAME[shape ?? seen ?? "portrait"];
  if (src && !failed) {
    return (
      <img
        src={src}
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
        className={`${className} ${natural ? "w-auto max-w-none" : `${frame} h-auto object-cover`} shrink-0 self-start rounded-sm bg-line shadow-sm`}
      />
    );
  }
  return (
    <div
      aria-hidden="true"
      className={`${className} flex aspect-[2/3] shrink-0 self-start flex-col justify-between overflow-hidden rounded-sm bg-band p-[0.6em] text-on-band shadow-sm`}
    >
      <span className="serif line-clamp-5 block w-full text-[1.15em] leading-tight break-words text-on-band">{title}</span>
      <span className="line-clamp-2 block w-full text-[0.85em] leading-tight">{author}</span>
    </div>
  );
}
