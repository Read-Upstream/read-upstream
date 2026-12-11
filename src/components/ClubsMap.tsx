import { UsMap, projectUS, type MapDot, type MapPin } from "@/components/UsMap";
import { cityOf } from "@/lib/clubs";
import { todayISO } from "@/lib/dates";
import type { homepageClubs } from "@/lib/db";
import type { ListedMarathonEvent } from "@/lib/marathon-events";

type MapClub = Awaited<ReturnType<typeof homepageClubs>>[number];

/** When a club started: the month it says it began meeting, or its first meeting. */
function startOf(c: MapClub) {
  return c.founded ?? c.meetings[0]?.date ?? null;
}

/**
 * The book club network map, with its legend: one pin for each town with a club that has begun meeting, every
 * virtual club on the computer to the right, and a dot for each listed read-a-thon. The homepage and /clubs both
 * show this one component, so the two never drift apart.
 */
export function ClubsMap({ clubs, marathons, className = "" }: { clubs: MapClub[]; marathons: Pick<ListedMarathonEvent, "lat" | "lng" | "town">[]; className?: string }) {
  const today = todayISO();
  const dated = clubs.filter((c) => startOf(c));
  const started = dated.filter((c) => startOf(c)! < today || c.meetings.some((m) => m.date <= today));
  const pins: MapPin[] = started.flatMap((c) => {
    const xy = c.pin ? projectUS(c.pin.lat, c.pin.lng) : null;
    if (!xy) return [];
    const left = xy[0] < 300;
    return [{ x: xy[0], y: xy[1], label: c.town ? cityOf(c.town) : c.name, ...(left ? { dx: -28, anchor: "end" as const } : {}) }];
  });
  const dots: MapDot[] = marathons.flatMap((m) => {
    const xy = m.lat != null && m.lng != null ? projectUS(m.lat, m.lng) : null;
    return xy ? [{ x: xy[0], y: xy[1], label: m.town }] : [];
  });
  return (
    <div className={className}>
      <UsMap className="mx-auto w-full max-w-4xl" pins={pins} online={dated.filter((c) => c.online).map((c) => c.name)} dots={dots} />
      <p className="mt-2 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-sm text-fg-muted">
        <span className="flex items-center gap-2">
          <svg width="14" height="18" viewBox="-12 -34 24 36" aria-hidden="true">
            <path d="M0 0 c-1.8 -6.5 -11 -12 -11 -21 a11 11 0 0 1 22 0 c0 9 -9.2 14.5 -11 21 Z" fill="var(--accent)" stroke="var(--fg)" strokeWidth="2" strokeLinejoin="round" />
            <circle cx="0" cy="-21" r="4" fill="var(--surface)" stroke="var(--fg)" strokeWidth="1.6" />
          </svg>
          Book club
        </span>
        {marathons.length > 0 && (
          <span className="flex items-center gap-2">
            <svg width="14" height="14" viewBox="-10 -10 20 20" aria-hidden="true"><circle r="8" fill="var(--surface)" stroke="var(--fg)" strokeWidth="2" /><circle r="4" fill="var(--accent)" /></svg>
            Read-a-thon
          </span>
        )}
      </p>
    </div>
  );
}
