import { parseTime } from "./clubs";
import { SITE } from "./site";
import { UNDATED } from "./dates";
import type { Meeting } from "./types";
import { zonedInstant } from "./where";

/**
 * One meeting as a calendar event. Shared by "Add to Google Calendar" and the .ics file for Apple and Outlook.
 * Times are the club's local time; `timeZone` says which zone that is.
 */
export type CalendarEvent = {
  title: string;
  /** YYYY-MM-DD */
  date: string;
  /** "19:30", or null for an all-day event when the club has no set time. */
  start: string | null;
  /** Minutes. */
  minutes: number;
  location: string | null;
  description: string;
  url: string;
  timeZone: string;
  uid: string;
};

export function eventFor(
  club: { name: string; slug: string; place: string | null; meeting_time: string | null; time_zone?: string | null },
  meeting: Pick<Meeting, "id" | "number" | "date" | "book_title" | "book_author"> & { date_precision?: Meeting["date_precision"] },
  details: { place?: string | null; start_time?: string | null; address?: string | null; video_url?: string | null } = {},
): CalendarEvent | null {
  // Only a meeting with an exact day goes in a calendar: "February 2027" must not land on 1 February.
  if (meeting.date === UNDATED || (meeting.date_precision && meeting.date_precision !== "day")) return null;
  const url = `${SITE.url}/c/${club.slug}/m/${meeting.number}`;
  const place = details.place ?? club.place;
  // The address (members only) is the useful bit for a map; the place name rides along in front of it.
  const location = details.video_url || [place, details.address].filter(Boolean).join(", ") || null;
  const reading = meeting.book_title
    ? `Reading ${meeting.book_title}${meeting.book_author ? ` by ${meeting.book_author}` : ""}.`
    : "Book to be chosen.";
  return {
    title: `${club.name}${meeting.book_title ? `: ${meeting.book_title}` : ""}`,
    date: meeting.date,
    start: parseTime(details.start_time ?? club.meeting_time),
    minutes: 120,
    location,
    description: [reading, details.video_url ? `Join the call: ${details.video_url}` : "", `RSVP and questions: ${url}`].filter(Boolean).join("\n\n"),
    url,
    timeZone: club.time_zone || SITE.timeZone,
    uid: `${meeting.id}@readupstream.org`,
  };
}

const ymd = (d: string) => d.replace(/-/g, "");
function plusDays(date: string, n: number) {
  const d = new Date(date + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
/** Local start and end as YYYYMMDDTHHMMSS (no zone), or all-day YYYYMMDD pairs. */
function span(e: CalendarEvent): { allDay: boolean; start: string; end: string } {
  if (!e.start) return { allDay: true, start: ymd(e.date), end: ymd(plusDays(e.date, 1)) };
  const [h, m] = e.start.split(":").map(Number);
  const total = h * 60 + m + e.minutes;
  const endDate = plusDays(e.date, Math.floor(total / 1440));
  const eh = Math.floor((total % 1440) / 60);
  const em = total % 60;
  const t = (hh: number, mm: number) => `T${String(hh).padStart(2, "0")}${String(mm).padStart(2, "0")}00`;
  return { allDay: false, start: ymd(e.date) + t(h, m), end: ymd(endDate) + t(eh, em) };
}

/** Opens Google Calendar's "new event" page, filled in, for whichever Google account is signed in. */
export function googleCalendarUrl(e: CalendarEvent) {
  const s = span(e);
  const p = new URLSearchParams({ action: "TEMPLATE", text: e.title, dates: `${s.start}/${s.end}`, details: e.description });
  if (e.location) p.set("location", e.location);
  if (!s.allDay) p.set("ctz", e.timeZone);
  return `https://calendar.google.com/calendar/render?${p}`;
}

/** Opens Outlook on the web (Outlook.com and Microsoft 365) with the meeting filled in. */
export function outlookCalendarUrl(e: CalendarEvent) {
  const p = new URLSearchParams({ path: "/calendar/action/compose", rru: "addevent", subject: e.title, body: e.description });
  if (e.start) {
    const start = zonedInstant(e.date, e.start, e.timeZone);
    p.set("startdt", start.toISOString());
    p.set("enddt", new Date(start.getTime() + e.minutes * 60000).toISOString());
  } else {
    p.set("allday", "true");
    p.set("startdt", e.date);
    p.set("enddt", plusDays(e.date, 1));
  }
  if (e.location) p.set("location", e.location);
  // Spaces as %20, not "+": Outlook shows a literal "+" otherwise.
  return `https://outlook.live.com/calendar/0/deeplink/compose?${p.toString().replace(/\+/g, "%20")}`;
}

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** An .ics file for Apple Calendar and Outlook. */
export function icsFor(e: CalendarEvent) {
  const s = span(e);
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  return (
    [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Read Upstream//Book club//EN",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      `UID:${e.uid}`,
      `DTSTAMP:${stamp}`,
      s.allDay ? `DTSTART;VALUE=DATE:${s.start}` : `DTSTART;TZID=${e.timeZone}:${s.start}`,
      s.allDay ? `DTEND;VALUE=DATE:${s.end}` : `DTEND;TZID=${e.timeZone}:${s.end}`,
      `SUMMARY:${esc(e.title)}`,
      `DESCRIPTION:${esc(e.description)}`,
      e.location ? `LOCATION:${esc(e.location)}` : "",
      `URL:${e.url}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ]
      .filter(Boolean)
      .join("\r\n") + "\r\n"
  );
}
