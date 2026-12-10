import "server-only";
import { getChapters, rawChapter } from "./db";
import { detailsFor } from "./meetings";
import { addDays, isUndated } from "./dates";
import { zoneShort } from "./where";
import { SITE } from "./site";

/** What the site-wide banner says, when a featured club has a session coming up. */
export type Banner = {
  club: string;
  href: string;
  /** "Tonight", "Tomorrow", or a weekday. */
  when: string;
  date: string;
  /** "9 PM Eastern", or null when no time is set. */
  time: string | null;
  rawTime: string | null;
  tz: string | null;
  book: string | null;
  online: boolean;
};

/** How many days before a session the banner starts showing. */
export const BANNER_DAYS = 2;

function todayIn(tz: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

export async function currentBanner(): Promise<Banner | null> {
  const clubs = await getChapters();
  for (const c of clubs) {
    const raw = await rawChapter(c.slug);
    if (!raw?.featured) continue;
    const tz = c.time_zone ?? SITE.timeZone;
    const today = todayIn(tz);
    const m = c.meetings.find(
      (x) => !isUndated(x.date) && x.date_precision === "day" && x.date >= today && x.date <= addDays(today, BANNER_DAYS),
    );
    if (!m) continue;
    const d = (await detailsFor([m.id]))[m.id];
    const t = d.start_time ?? c.meeting_time;
    const when =
      m.date === today
        ? "Today"
        : m.date === addDays(today, 1)
          ? "Tomorrow"
          : new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "long" }).format(new Date(m.date + "T12:00:00Z"));
    return {
      club: c.name,
      href: `/c/${c.slug}/m/${m.number}`,
      when,
      date: m.date,
      time: t ? `${t}${c.virtual && c.time_zone ? ` ${zoneShort(c.time_zone)}` : ""}` : null,
      rawTime: t,
      tz: c.virtual ? c.time_zone : null,
      book: m.book_title,
      online: c.virtual,
    };
  }
  return null;
}
