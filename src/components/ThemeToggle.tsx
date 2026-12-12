"use client";

import { useSyncExternalStore } from "react";
import { THEME_KEY, type Theme } from "@/design/theme";

function subscribe(cb: () => void) {
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  const obs = new MutationObserver(cb);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  // Follow the system while the visitor hasn't picked a theme themselves.
  const onSystem = () => {
    if (!localStorage.getItem(THEME_KEY)) document.documentElement.dataset.theme = mq.matches ? "dark" : "light";
  };
  mq.addEventListener("change", onSystem);
  return () => {
    obs.disconnect();
    mq.removeEventListener("change", onSystem);
  };
}

/** Switches between light and dark; the choice is remembered on this device. On My Account › Settings, `label`led
 *  with words (it left the header for your initials; Jordan, 11 Dec). `row` makes it one row of the account menu,
 *  drawn only by `className` so it is exactly the height of the Settings and Sign out rows beside it (Jordan, 12 Dec). */
export function ThemeToggle({ className = "", label = false, row = false }: { className?: string; label?: boolean; row?: boolean }) {
  const theme = useSyncExternalStore<Theme | null>(
    subscribe,
    () => (document.documentElement.dataset.theme as Theme) ?? "light",
    () => null,
  );
  const next: Theme = theme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      className={row ? `${className} justify-between gap-3 text-left` : `${label ? "inline-flex min-h-11 items-center gap-2" : "icon-btn"} ${className}`}
      aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      title={theme === "dark" ? "Light mode" : "Dark mode"}
      onClick={() => {
        document.documentElement.dataset.theme = next;
        try {
          localStorage.setItem(THEME_KEY, next);
        } catch {}
      }}
    >
      {row && <span>{theme === "dark" ? "Light mode" : "Dark mode"}</span>}
      {/* Before hydration the button shows the moon; both icons use currentColor. */}
      {theme === "dark" ? (
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
        </svg>
      )}
      {label && !row && (theme === "dark" ? "Light mode" : "Dark mode")}
    </button>
  );
}
