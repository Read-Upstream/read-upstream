/**
 * Where a club meets: in person (a place) or virtually (a video call). A club is one
 * or the other. The video link is private to members; the public only ever sees
 * "Virtual".
 */

/** The time zones offered to virtual clubs, US first. Any IANA zone is accepted. */
export const TIME_ZONES: { id: string; label: string; short: string }[] = [
  { id: "America/New_York", label: "Eastern (New York)", short: "Eastern" },
  { id: "America/Chicago", label: "Central (Chicago)", short: "Central" },
  { id: "America/Denver", label: "Mountain (Denver, Salt Lake City)", short: "Mountain" },
  { id: "America/Phoenix", label: "Mountain, no daylight saving (Phoenix)", short: "Arizona" },
  { id: "America/Los_Angeles", label: "Pacific (Los Angeles)", short: "Pacific" },
  { id: "America/Anchorage", label: "Alaska", short: "Alaska" },
  { id: "Pacific/Honolulu", label: "Hawaii", short: "Hawaii" },
  { id: "America/Toronto", label: "Eastern (Toronto)", short: "Eastern" },
  { id: "America/Vancouver", label: "Pacific (Vancouver)", short: "Pacific" },
  { id: "Europe/London", label: "UK (London)", short: "UK" },
  { id: "Europe/Berlin", label: "Central Europe (Berlin, Paris)", short: "Central Europe" },
  { id: "Australia/Sydney", label: "Australia Eastern (Sydney)", short: "Sydney" },
];

export function isTimeZone(tz: unknown): tz is string {
  if (typeof tz !== "string" || !tz || tz.length > 64) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** "America/Denver" -> "Mountain"; unknown zones -> the city part. */
export function zoneShort(tz: string | null | undefined) {
  if (!tz) return "";
  return TIME_ZONES.find((z) => z.id === tz)?.short ?? tz.split("/").pop()!.replace(/_/g, " ");
}

/** A video call link: https only, no spaces. Returns the cleaned URL or null. */
export function cleanVideoUrl(v: unknown): string | null {
  const s = String(v ?? "").trim();
  if (!s) return null;
  const withScheme = /^https?:\/\//i.test(s) ? s : `https://${s}`;
  try {
    const u = new URL(withScheme);
    if (u.protocol !== "https:" || !u.hostname.includes(".") || withScheme.length > 500) return null;
    return u.toString();
  } catch {
    return null;
  }
}

/** "Join on Zoom", "Join Google Meet", ... from the link. */
export function videoLabel(url: string) {
  let host = "";
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {}
  if (host.endsWith("zoom.us") || host.endsWith("zoom.com")) return "Join on Zoom";
  if (host === "meet.google.com") return "Join Google Meet";
  if (host.endsWith("teams.microsoft.com") || host.endsWith("teams.live.com")) return "Join on Teams";
  if (host.endsWith("webex.com")) return "Join on Webex";
  if (host.endsWith("jit.si")) return "Join on Jitsi";
  if (host.endsWith("whereby.com")) return "Join on Whereby";
  if (host.endsWith("discord.gg") || host.endsWith("discord.com")) return "Join on Discord";
  return "Join the video call";
}

/** Offset of `tz` from UTC at the given instant, in minutes (Denver in winter: -420). */
function offsetMinutes(tz: string, at: Date) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
      .formatToParts(at)
      .map((x) => [x.type, x.value]),
  );
  const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
  return Math.round((asUtc - at.getTime()) / 60000);
}

/** The instant a wall-clock time happens in a zone: ("2026-12-10", "20:00", "America/Denver") -> Date. */
export function zonedInstant(ymd: string, hhmm: string, tz: string): Date {
  const [y, mo, d] = ymd.split("-").map(Number);
  const [h, mi] = hhmm.split(":").map(Number);
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  let t = guess - offsetMinutes(tz, new Date(guess)) * 60000;
  // Once more, in case the guess fell on the other side of a daylight-saving change.
  t = guess - offsetMinutes(tz, new Date(t)) * 60000;
  return new Date(t);
}
