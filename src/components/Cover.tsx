"use client";
import { useState } from "react";

/** A book cover from Open Library, falling back to a typographic cover (title and author on ink). */
export function Cover({
  src,
  title,
  author,
  className = "w-16 text-[9px]",
  natural = false,
  credit,
}: {
  src?: string | null;
  title: string;
  author?: string | null;
  className?: string;
  /** Keep the image's own shape (e.g. wide picture books) instead of cropping to 2:3. Size it by height. */
  natural?: boolean;
  /** Licence credit for an openly licensed picture (Wikimedia Commons), shown on hover; all are listed on /books/cover-credits. */
  credit?: string | null;
}) {
  const [failed, setFailed] = useState(false);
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
          // Open Library returns a 1x1 image when it has no cover
          if ((e.target as HTMLImageElement).naturalWidth < 5) setFailed(true);
        }}
        className={`${className} ${natural ? "w-auto max-w-none" : "aspect-[2/3] h-auto object-cover"} shrink-0 self-start rounded-sm bg-line shadow-sm`}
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
