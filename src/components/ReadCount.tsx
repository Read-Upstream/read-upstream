"use client";

import { useSyncExternalStore } from "react";
import { titleKey } from "@/lib/title-key";

/**
 * The read-count badge: how many times Read Upstream clubs and read-a-thons have read a book (src/lib/read-counts.ts).
 * <Cover> puts one on the top right of every cover; <ReadCountLegend> explains it.
 * The counts load once per visit from /api/read-counts, so every page, cached or not, shows the same numbers.
 */
let counts: Record<string, number> | null = null;
let loading = false;
const listeners = new Set<() => void>();

function subscribe(fn: () => void) {
  listeners.add(fn);
  if (!counts && !loading) {
    loading = true;
    fetch("/api/read-counts")
      .then((r) => (r.ok ? r.json() : {}))
      .catch(() => ({}))
      .then((x: Record<string, number>) => {
        counts = x;
        listeners.forEach((l) => l());
      });
  }
  return () => listeners.delete(fn);
}

export function useReadCount(title: string) {
  const all = useSyncExternalStore(subscribe, () => counts, () => null);
  return all?.[titleKey(title)] ?? 0;
}

const times = (n: number) => (n === 1 ? "once" : n === 2 ? "twice" : `${n} times`);

const COVER_SIZE =
  "absolute right-[4cqw] top-[4cqw] h-[max(1rem,15cqw)] min-w-[max(1rem,15cqw)] px-[max(0.2rem,3cqw)] text-[max(0.625rem,8.5cqw)]";

/** The badge itself. By default it sits on the top right of a cover and scales with it (the cover is a size container). */
export function ReadCountBadge({ n, className = COVER_SIZE }: { n: number; className?: string }) {
  if (n < 1) return null;
  const label = `Read ${times(n)} by Read Upstream clubs and read-a-thons`;
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={`${className} flex items-center justify-center rounded-full bg-accent leading-none font-semibold text-on-accent tabular-nums shadow-sm ring-2 ring-surface`}
    >
      {n}
    </span>
  );
}

/** What the badges mean, for beside a row of covers. */
export function ReadCountLegend({ className = "" }: { className?: string }) {
  return (
    <p className={`flex items-center gap-2 text-sm text-fg-muted ${className}`}>
      {/* The size a badge has on the covers in the rows below. */}
      <span aria-hidden="true" className="shrink-0">
        <ReadCountBadge n={3} className="h-[1.375rem] min-w-[1.375rem] px-1 text-xs" />
      </span>
      <span>Times read by Read Upstream clubs and read-a-thons</span>
    </p>
  );
}
