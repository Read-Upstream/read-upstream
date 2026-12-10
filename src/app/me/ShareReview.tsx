"use client";

import { useState } from "react";

/** Where a reader's review earns them a following. Each opens the book there, ready to review. */
function sites(title: string, author: string | null) {
  const q = encodeURIComponent([title, author].filter(Boolean).join(" "));
  return [
    { name: "Goodreads", href: `https://www.goodreads.com/search?q=${q}` },
    { name: "Amazon", href: `https://www.amazon.com/s?k=${q}&i=stripbooks` },
    { name: "StoryGraph", href: `https://app.thestorygraph.com/browse?search_term=${q}` },
    { name: "LibraryThing", href: `https://www.librarything.com/search.php?search=${q}` },
  ];
}

/** "Share on:" links for a book someone reviewed, with their words ready to paste. */
export function ShareReview({ title, author, review, stars }: { title: string; author: string | null; review: string | null; stars: number | null }) {
  const [copied, setCopied] = useState(false);
  const text = [stars ? `${"★".repeat(stars)}${"☆".repeat(5 - stars)}` : "", review ?? ""].filter(Boolean).join("\n");
  return (
    <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
      <span className="text-fg-muted">Share on:</span>
      {sites(title, author).map((s) => (
        <a key={s.name} href={s.href} target="_blank" rel="noopener noreferrer" className="link">
          {s.name}
        </a>
      ))}
      {review && (
        <button
          type="button"
          className="link"
          onClick={() => {
            navigator.clipboard?.writeText(text).then(() => setCopied(true), () => {});
          }}
        >
          {copied ? "Copied" : "Copy my review"}
        </button>
      )}
    </p>
  );
}
