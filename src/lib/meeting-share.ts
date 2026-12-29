import "server-only";
import { createHash, createHmac, timingSafeEqual } from "crypto";
import { SITE } from "@/lib/site";
import { isKidsClub } from "@/lib/clubs";
import { meetingDateLabel } from "@/lib/history";
import { isUndated } from "@/lib/dates";
import { zoneShort } from "@/lib/where";
import type { ChapterWithMeetings, Meeting } from "@/lib/types";

/**
 * The link a member shares to one meeting. Its preview says the day and time, so the group sees them without opening
 * it (Jordan, 28 Dec). Meeting addresses can be guessed (/m/1, /m/2), and visitors see only the month (Jordan, 10 Dec),
 * so the day and time show only for a link carrying the meeting's key, which only members are given. The key opens
 * nothing else: whoever follows the link sees the page as they would without it.
 *
 * Kids' and family clubs have no such link: when they meet is for members, invite or not (Jordan, 22 Dec).
 */
function key(meetingId: string) {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || "local-dev-only";
  return createHmac("sha256", secret).update(`meeting-link:${meetingId}`).digest("base64url").slice(0, 16);
}

/** The address a member shares, or null where the club keeps its dates to members. Give it only to members. */
export function memberMeetingPath(c: ChapterWithMeetings, m: Meeting) {
  return isKidsClub(c.audience) ? null : `/c/${c.slug}/m/${m.number}?s=${key(m.id)}`;
}

export function meetingKeyMatches(c: ChapterWithMeetings, m: Meeting, given: unknown) {
  if (isKidsClub(c.audience) || typeof given !== "string") return false;
  const a = Buffer.from(key(m.id));
  const b = Buffer.from(given);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** "Thu, Jan 14, 2027, 7:30 PM", with the zone for a virtual club; only as much as the club has set. */
export function meetingWhenText(c: ChapterWithMeetings, m: Meeting, startTime: string | null) {
  const time = startTime ?? c.meeting_time;
  const timed = time && m.date_precision === "day" && !isUndated(m.date);
  const zone = c.virtual ? zoneShort(c.time_zone) : "";
  return `${meetingDateLabel(m)}${timed ? `, ${time}${zone ? ` ${zone}` : ""}` : ""}`;
}

/** The preview picture's address. `v` changes with what the picture says, so a moved meeting never shows an old one. */
export function meetingImageUrl(c: ChapterWithMeetings, m: Meeting, when: string) {
  const v = createHash("sha256").update(JSON.stringify([c.name, when, m.book_title, m.book_cover_url])).digest("hex").slice(0, 10);
  return `${SITE.url}/c/${c.slug}/m/${m.number}/preview?s=${key(m.id)}&v=${v}`;
}
