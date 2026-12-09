import { SITE } from "./site";
import { todayISO } from "./dates";
import type { Meeting } from "./types";

/** The club's own address: readupstream.org/<short name>, or its /c/ page. */
export function clubAddress(c: { slug: string; shortName?: string | null }, origin = SITE.url) {
  return c.shortName ? `${origin}/${c.shortName}` : `${origin}/c/${c.slug}`;
}

/** Links that never change, for printing: they always point at the latest meeting / the invite. */
export function rateLink(c: { slug: string; shortName?: string | null }, recordKey: string, origin = SITE.url) {
  return `${origin}/${c.shortName ?? c.slug}/rate?k=${encodeURIComponent(recordKey)}`;
}
export function joinLink(c: { slug: string; shortName?: string | null }, inviteCode: string, origin = SITE.url) {
  return `${origin}/${c.shortName ?? c.slug}/join?i=${encodeURIComponent(inviteCode)}`;
}

/** The meeting to rate now: today's, or else the most recent one that has happened. */
export function meetingToRate(meetings: Meeting[]): Meeting | null {
  const today = todayISO();
  const live = meetings.filter((m) => !m.imported && m.date <= today).sort((a, b) => b.date.localeCompare(a.date));
  return live[0] ?? null;
}
