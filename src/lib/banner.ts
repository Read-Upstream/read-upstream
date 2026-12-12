import "server-only";
import { bannerChapters } from "./db";
import { detailsFor } from "./meetings";
import { addDays } from "./dates";
import { zoneShort } from "./where";
import { SITE } from "./site";
import { nextSession, takesNewMembers } from "./clubs";

/**
 * The announcement bar under the header (Jordan, 12 Dec): a featured club's next session, its book and a sign-up
 * link, on every page, for as long as a session is coming up. The club's organizer can switch it off.
 */
export type Banner = {
  /** Changes with each session, so hiding one session's bar doesn't hide the next. */
  id: string;
  club: string;
  /** Where the link goes: Join and RSVP when the club takes new members, otherwise the session's page. */
  href: string;
  signup: boolean;
  /** "Today", "Tomorrow", a weekday this week, "Thursday, Jan 8", or "February 2027" when only the month is set. */
  when: string;
  date: string;
  /** "8 PM Eastern", or null when no time or no day is set. */
  time: string | null;
  rawTime: string | null;
  tz: string | null;
  /** Only what's public: "Virtual", or the club's town. Never the venue or address. */
  where: string | null;
  book: string | null;
};

function todayIn(tz: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

function whenLabel(date: string, today: string) {
  if (date === today) return "Today";
  if (date === addDays(today, 1)) return "Tomorrow";
  const d = new Date(date + "T12:00:00Z");
  const fmt: Intl.DateTimeFormatOptions =
    date <= addDays(today, 6) ? { weekday: "long" } : { weekday: "long", month: "short", day: "numeric" };
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...fmt }).format(d);
}

function monthLabel(date: string) {
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "long", year: "numeric" }).format(new Date(date + "T12:00:00Z"));
}

export async function currentBanner(): Promise<Banner | null> {
  for (const c of await bannerChapters()) {
    const tz = c.time_zone ?? SITE.timeZone;
    const today = todayIn(tz);
    const m = nextSession(c.meetings, today);
    if (!m) continue;
    const d = (await detailsFor([m.id]))[m.id];
    const dayKnown = m.date_precision === "day";
    const t = dayKnown ? d.start_time ?? c.meeting_time : null;
    const signup = takesNewMembers(c);
    return {
      id: `${c.slug}/${m.number}/${m.date}`,
      club: c.name,
      href: signup ? `/c/${c.slug}/join` : `/c/${c.slug}/m/${m.number}`,
      signup,
      when: dayKnown ? whenLabel(m.date, today) : `${monthLabel(m.date)}, date pending`,
      date: m.date,
      time: t ? `${t}${c.virtual && c.time_zone ? ` ${zoneShort(c.time_zone)}` : ""}` : null,
      rawTime: t,
      tz: c.virtual ? c.time_zone : null,
      where: c.virtual ? "Virtual" : c.town,
      book: m.book_title,
    };
  }
  return null;
}
