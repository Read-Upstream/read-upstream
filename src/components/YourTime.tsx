"use client";

import { useSyncExternalStore } from "react";
import { parseTime } from "@/lib/clubs";
import { zonedInstant } from "@/lib/where";

const noop = () => () => {};

/**
 * Online clubs span time zones. When the reader's zone differs from the club's,
 * shows the same meeting in their own time: " (7 PM your time)".
 */
export function YourTime({ date, time, tz, className }: { date: string; time: string | null; tz: string | null; className?: string }) {
  const label = useSyncExternalStore(
    noop,
    () => localLabel(date, time, tz),
    () => "",
  );
  return label ? <span className={className}> ({label} your time)</span> : null;
}

function localLabel(date: string, time: string | null, tz: string | null) {
  const hhmm = parseTime(time);
  if (!tz || !hhmm || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return "";
  const mine = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (!mine || mine === tz) return "";
  const at = zonedInstant(date, hhmm, tz);
  const fmt = (zone: string) =>
    new Intl.DateTimeFormat("en-US", { timeZone: zone, weekday: "short", hour: "numeric", minute: "2-digit" }).format(at);
  if (fmt(mine) === fmt(tz)) return "";
  const sameDay = new Intl.DateTimeFormat("en-CA", { timeZone: mine }).format(at) === date;
  const out = new Intl.DateTimeFormat("en-US", {
    timeZone: mine,
    ...(sameDay ? {} : { weekday: "short" }),
    hour: "numeric",
    minute: "2-digit",
  })
    .format(at)
    .replace(":00", "");
  return out;
}
