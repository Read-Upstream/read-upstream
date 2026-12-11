"use client";

import { useState } from "react";
import type { StoreLink } from "@/lib/store-links";

/**
 * "Copy and share on:" links for a book someone reviewed, with their words ready to paste. Each link opens the
 * book's own page on that site (src/lib/store-links.ts), so the reader can paste their review straight in.
 */
export function ShareReview({ links, review, stars }: { links: StoreLink[]; review: string | null; stars: number | null }) {
  const [copied, setCopied] = useState(false);
  const text = [stars ? `${"★".repeat(stars)}${"☆".repeat(5 - stars)}` : "", review ?? ""].filter(Boolean).join("\n");
  return (
    <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
      <span className="text-fg-muted">Copy and share on:</span>
      {links.map((s) => (
        <a
          key={s.name}
          href={s.href}
          target="_blank"
          rel="noopener noreferrer"
          className="link"
          // Opening a site copies the review too, ready to paste into its review box.
          onClick={() => {
            if (text) navigator.clipboard?.writeText(text).then(() => setCopied(true), () => {});
          }}
        >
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
