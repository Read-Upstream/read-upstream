"use client";

import { useState } from "react";
import { ShareIcon } from "./ClubIcons";

/**
 * One button that sends a link: the phone's share sheet where there is one, else it copies the link and says
 * "Link copied". Only the link is shared, never a "Join me at …" line (Jordan, 12 Dec): the link's preview already
 * shows the page's title and image, so every shared page needs a good Open Graph title and image (src/lib/share.ts).
 * Never a Copy link button beside it.
 */
export function CopyShare({
  url,
  shareLabel = "Share",
  copyLabel = "Copy link",
  className = "",
  secondary = false,
  copyOnly = false,
  asPhone = false,
}: {
  url: string;
  /** The button where the device can share (a phone). */
  shareLabel?: string;
  /** The button where it can't (most desktops): it copies the link instead. */
  copyLabel?: string;
  className?: string;
  /** A secondary button, for pages whose primary action is something else. */
  secondary?: boolean;
  /** Always copy, never the share sheet (book pages, where Propose this does the sharing). */
  copyOnly?: boolean;
  /** Show the button a phone would get, whatever this device can do (the homepage demo phone). */
  asPhone?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const canShare = !copyOnly && (asPhone || (typeof navigator !== "undefined" && typeof navigator.share === "function"));

  function share() {
    navigator.share({ url }).catch(() => {});
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link", url);
    }
  }

  const style = secondary ? "btn-secondary" : "btn-primary";
  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {canShare ? (
        <button type="button" className={`${style} gap-2`} onClick={share}>
          <ShareIcon size={20} onSalmon={!secondary} />
          {shareLabel}
        </button>
      ) : (
        <button type="button" className={style} onClick={copy}>
          <span aria-live="polite">{copied ? "Link copied" : copyLabel}</span>
        </button>
      )}
    </div>
  );
}
