"use client";

import { useEffect, useState } from "react";

const KEY = "ru-edition-settings";
const DEFAULTS = { words: true, names: true, tidbits: true, large: false };
type Settings = typeof DEFAULTS;
const LABELS: [keyof Settings, string][] = [
  ["words", "Word help"],
  ["names", "Name sounds"],
  ["tidbits", "Tidbits"],
  ["large", "Large type"],
];

/** Switches for a read-a-thon edition, remembered on this device. They set data attributes on the edition's wrapper
 *  (`#edition`, a `group/ed`), and the text hides or restyles itself with group-data variants, so nothing re-renders. */
export function EditionSettings() {
  const [s, setS] = useState<Settings>(DEFAULTS);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- read once from this device after hydration
      if (saved) setS({ ...DEFAULTS, ...saved });
    } catch {}
  }, []);

  useEffect(() => {
    const el = document.getElementById("edition");
    if (!el) return;
    for (const [k] of LABELS) el.dataset[k] = s[k] ? "on" : "off";
  }, [s]);

  function flip(k: keyof Settings) {
    const next = { ...s, [k]: !s[k] };
    setS(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {}
  }

  return (
    <div className="flex flex-wrap gap-2 print:hidden" role="group" aria-label="Show in the text">
      {LABELS.map(([k, label]) => (
        <button key={k} type="button" className="chip btn-sm" aria-pressed={s[k]} onClick={() => flip(k)}>
          {label}
        </button>
      ))}
    </div>
  );
}
