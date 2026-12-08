"use client";

import { useState } from "react";
import { ShareIcon } from "./ClubIcons";

/** Copy a link, or open the phone's share sheet when there is one. */
export function CopyShare({
  url,
  text,
  title,
  shareLabel = "Share",
  copyLabel = "Copy link",
  className = "",
}: {
  url: string;
  text?: string;
  title?: string;
  shareLabel?: string;
  copyLabel?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link", url);
    }
  }

  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {canShare && (
        <button
          type="button"
          className="btn-primary gap-2"
          onClick={() => navigator.share({ url, text, title }).catch(() => {})}
        >
          <ShareIcon size={20} onSalmon />
          {shareLabel}
        </button>
      )}
      <button type="button" className={canShare ? "btn-secondary" : "btn-primary"} onClick={copy}>
        <span aria-live="polite">{copied ? "Copied" : copyLabel}</span>
      </button>
    </div>
  );
}
