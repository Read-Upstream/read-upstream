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
  copyText,
  className = "",
  secondary = false,
  copyOnly = false,
  shareFirst = false,
  asPhone = false,
}: {
  url: string;
  text?: string;
  title?: string;
  shareLabel?: string;
  copyLabel?: string;
  /** What the copy button copies, if not the link (e.g. a whole message). */
  copyText?: string;
  className?: string;
  /** Use secondary buttons only, for pages whose primary action is something else. */
  secondary?: boolean;
  /** Only the copy button, no share sheet (book pages, where Propose this does the sharing). */
  copyOnly?: boolean;
  /** Share where the device can share, else Copy: never both side by side (Jordan, 10 Dec, for invite links). */
  shareFirst?: boolean;
  /** Show the buttons a phone would get, whatever this device can do (the homepage demo phone). */
  asPhone?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const canShare = asPhone || (typeof navigator !== "undefined" && typeof navigator.share === "function");

  // Many share targets (Messages on a Mac, WhatsApp, Gmail) keep `text` and drop `url`, which sent
  // "Join me at …:" with no link (Jordan, 11 Dec). So the link always goes in the text itself.
  function share() {
    const body = text ? (text.includes(url) ? text : `${text} ${url}`) : undefined;
    const data: ShareData = body ? { title, text: body } : { title, url };
    navigator.share(data).catch(() => {});
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(copyText ?? url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this", copyText ?? url);
    }
  }

  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {canShare && !copyOnly && (
        <button
          type="button"
          className={`${secondary ? "btn-secondary" : "btn-primary"} gap-2`}
          onClick={share}
        >
          <ShareIcon size={20} onSalmon={!secondary} />
          {shareLabel}
        </button>
      )}
      {!(shareFirst && canShare && !copyOnly) && (
        <button type="button" className={(canShare && !copyOnly) || secondary ? "btn-secondary" : "btn-primary"} onClick={copy}>
          <span aria-live="polite">{copied ? "Copied" : copyLabel}</span>
        </button>
      )}
    </div>
  );
}
