import { getChapter } from "@/lib/db";
import { parseTime } from "@/lib/clubs";
import { SITE } from "@/lib/site";
import { UNDATED } from "@/lib/dates";
import { detailsFor } from "@/lib/meetings";
import { chapterPrivate } from "@/lib/db";
import { currentPerson, roleIn } from "@/lib/members";
import { zonedInstant } from "@/lib/where";

const utcStamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");

export const dynamic = "force-dynamic";

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");

/** An .ics file for one meeting, so members can add it to their calendar in one tap. */
export async function GET(_req: Request, ctx: RouteContext<"/c/[slug]/m/[number]/calendar">) {
  const { slug, number } = await ctx.params;
  const c = await getChapter(slug);
  const m = c?.meetings.find((x) => x.number === Number(number));
  if (!c || !m || m.date === UNDATED) return new Response("Not found", { status: 404 });

  const d = (await detailsFor([m.id]))[m.id];
  // Online clubs: the call link goes in the invite only for members.
  const me = c.virtual ? await currentPerson() : null;
  const isMember = Boolean(me && (await roleIn(c.id, me.id)));
  const video = c.virtual && isMember ? d.video_url ?? (await chapterPrivate(slug))?.videoUrl ?? null : null;
  const place = c.virtual ? video ?? "Online" : d.place ?? c.place;
  const ymd = m.date.replace(/-/g, "");
  const t = parseTime(d.start_time ?? c.meeting_time);
  // Floating local time (no time zone): the meeting happens wherever the club is.
  let start: string, end: string;
  if (t && c.virtual && c.time_zone) {
    // Online clubs span time zones: a fixed instant, so each member's calendar shows their own time.
    const at = zonedInstant(m.date, t, c.time_zone);
    start = `DTSTART:${utcStamp(at)}`;
    end = `DTEND:${utcStamp(new Date(at.getTime() + 2 * 3600_000))}`;
  } else if (t) {
    const [h, min] = t.split(":").map(Number);
    const endH = Math.min(h + 2, 23);
    start = `DTSTART:${ymd}T${String(h).padStart(2, "0")}${String(min).padStart(2, "0")}00`;
    end = `DTEND:${ymd}T${String(endH).padStart(2, "0")}${String(min).padStart(2, "0")}00`;
  } else {
    const next = new Date(m.date + "T12:00:00Z");
    next.setUTCDate(next.getUTCDate() + 1);
    start = `DTSTART;VALUE=DATE:${ymd}`;
    end = `DTEND;VALUE=DATE:${next.toISOString().slice(0, 10).replace(/-/g, "")}`;
  }
  const url = `${SITE.url}/c/${c.slug}/m/${m.number}`;
  const summary = `${c.name}${m.book_title ? `: ${m.book_title}` : ""}`;
  const desc = [
    m.book_title ? `Reading ${m.book_title}${m.book_author ? ` by ${m.book_author}` : ""}.` : "Book to be chosen.",
    video ? `Join the video call: ${video}` : null,
    url,
  ]
    .filter(Boolean)
    .join("\n");
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");

  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Read Upstream//Book club//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${m.id}@readupstream.org`,
    `DTSTAMP:${stamp}`,
    start,
    end,
    `SUMMARY:${esc(summary)}`,
    `DESCRIPTION:${esc(desc)}`,
    place ? `LOCATION:${esc(place)}` : "",
    `URL:${url}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ]
    .filter(Boolean)
    .join("\r\n");

  return new Response(ics + "\r\n", {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${c.slug}-${m.number}.ics"`,
      "Cache-Control": "no-store",
    },
  });
}
