"use client";

import { useState, useSyncExternalStore } from "react";
import { Mark } from "./Mark";

type OS = "iphone" | "android";
const noop = () => () => {};

function IosShare() {
  return (
    <svg viewBox="0 0 24 24" width={20} height={20} aria-hidden="true" className="inline align-text-bottom" fill="none" stroke="#1E2E3A" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 9H6v11h12V9h-2M12 14V3M8.5 6.5 12 3l3.5 3.5" />
    </svg>
  );
}
function Dots() {
  return (
    <svg viewBox="0 0 24 24" width={20} height={20} aria-hidden="true" className="inline align-text-bottom" fill="#1E2E3A">
      <circle cx="12" cy="5" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="12" cy="19" r="2" />
    </svg>
  );
}

const STEPS: Record<OS, { browser: string; steps: React.ReactNode[] }> = {
  iphone: {
    browser: "Safari",
    steps: [
      <>Open readupstream.org in <b>Safari</b>.</>,
      <>Tap the Share button <IosShare /> at the bottom of the screen (at the top on iPad).</>,
      <>Scroll down and tap <b>Add to Home Screen</b>.</>,
      <>Tap <b>Add</b> in the top-right corner.</>,
    ],
  },
  android: {
    browser: "Chrome",
    steps: [
      <>Open readupstream.org in <b>Chrome</b>.</>,
      <>Tap the menu <Dots /> in the top-right corner.</>,
      <>Tap <b>Add to Home screen</b> (or <b>Install app</b>).</>,
      <>Tap <b>Add</b> or <b>Install</b> to confirm.</>,
    ],
  },
};

/** How to save Read Upstream to your phone's home screen, so it opens like an app. */
export function HomeScreenSteps({ compact = false }: { compact?: boolean }) {
  const guess = useSyncExternalStore<OS | null>(
    noop,
    () => (/android/i.test(navigator.userAgent) ? "android" : /iphone|ipad|ipod/i.test(navigator.userAgent) ? "iphone" : null),
    () => null,
  );
  const [picked, setPicked] = useState<OS | null>(null);
  const os: OS = picked ?? guess ?? "iphone";
  const standalone = useSyncExternalStore(noop, () => window.matchMedia("(display-mode: standalone)").matches, () => false);

  if (standalone) return null;

  return (
    <section className={`card ${compact ? "p-4" : "p-5 sm:p-6"}`} aria-labelledby="hs-title">
      <div className="flex items-center gap-3">
        <Mark size={compact ? 36 : 44} />
        <div>
          <h2 id="hs-title" className={compact ? "text-lg" : "text-xl sm:text-2xl"}>Put Read Upstream on your home screen</h2>
          <p className="text-sm text-muted">It opens like an app, with no app store and nothing to update.</p>
        </div>
      </div>
      <div className="mt-4 inline-flex rounded-md border-[1.5px] border-ink p-0.5" role="tablist" aria-label="Phone">
        {(["iphone", "android"] as OS[]).map((o) => (
          <button
            key={o}
            type="button"
            role="tab"
            aria-selected={os === o}
            onClick={() => setPicked(o)}
            className={`min-h-10 rounded px-4 text-sm font-semibold ${os === o ? "bg-ink text-paper" : "text-ink"}`}
          >
            {o === "iphone" ? "iPhone" : "Android"}
          </button>
        ))}
      </div>
      <ol className="mt-4 space-y-3">
        {STEPS[os].steps.map((s, i) => (
          <li key={i} className="flex gap-3">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-salmon text-sm font-semibold text-ink">{i + 1}</span>
            <span className="pt-0.5">{s}</span>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-sm text-muted">
        {os === "iphone"
          ? "Using Chrome on iPhone? Tap the share button next to the address bar, then Add to Home Screen."
          : "Using Samsung Internet? Tap the menu, then Add page to, then Home screen."}
      </p>
    </section>
  );
}
