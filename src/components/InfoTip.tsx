"use client";

import { useId, useState, type ReactNode } from "react";

/**
 * A short explanation behind a small (i) button: shows on hover, on keyboard focus and on tap (phones), and closes
 * with Escape or a second tap. Use it for a term worth one paragraph, such as "Weighted representation voting".
 *
 *   <InfoTip label="About weighted representation voting">Each vote counts by…</InfoTip>
 */
export function InfoTip({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <span className="relative inline-flex align-middle" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-describedby={open ? id : undefined}
        onClick={() => setOpen((o) => !o)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
        className="inline-flex size-7 items-center justify-center rounded-full text-fg-muted hover:text-fg"
      >
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5M12 8h.01" />
        </svg>
      </button>
      {open && (
        <span id={id} role="tooltip" className="card absolute left-1/2 top-full z-30 mt-1 w-72 max-w-[80vw] -translate-x-1/2 p-3 text-left text-sm font-normal text-fg shadow-lg">
          {children}
        </span>
      )}
    </span>
  );
}
