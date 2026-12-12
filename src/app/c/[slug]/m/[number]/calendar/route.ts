import { chapterPrivate, getChapter } from "@/lib/db";
import { UNDATED } from "@/lib/dates";
import { detailsFor, meetingAddress } from "@/lib/meetings";
import { currentPerson, roleIn } from "@/lib/members";
import { eventFor, googleCalendarUrl, icsFor, outlookCalendarUrl } from "@/lib/calendar";

export const dynamic = "force-dynamic";

/**
 * "Add to calendar". Signed in: opens Google Calendar with the meeting filled in
 * (?as=outlook: Outlook on the web; ?as=ics: an .ics file for Apple Calendar and desktop Outlook). Signed out: asks you to sign in first.
 * Members only: anyone else goes back to the meeting page, which shows them just the month.
 */
export async function GET(req: Request, ctx: RouteContext<"/c/[slug]/m/[number]/calendar">) {
  const { slug, number } = await ctx.params;
  const u = new URL(req.url);
  const here = `/c/${slug}/m/${number}/calendar${u.search}`;
  const me = await currentPerson();
  if (!me) return Response.redirect(new URL(`/signin?why=calendar&next=${encodeURIComponent(here)}`, u), 303);

  const c = await getChapter(slug);
  const m = c?.meetings.find((x) => x.number === Number(number));
  if (!c || !m || m.date === UNDATED) return new Response("Not found", { status: 404 });

  const [d, role] = await Promise.all([detailsFor([m.id]).then((x) => x[m.id]), roleIn(c.id, me.id)]);
  // Where and when a club meets is for its members (Jordan, 10 Dec).
  if (!role) return Response.redirect(new URL(`/c/${slug}/m/${number}`, u), 303);
  // Only members get the street address in their calendar.
  const priv = role ? await chapterPrivate(slug) : null;
  const address = role && !c.virtual ? (await meetingAddress(m.id))?.address ?? priv?.address ?? null : null;
  // Virtual clubs: only members get the video call link.
  const video_url = role && c.virtual ? d.video_url ?? priv?.videoUrl ?? null : null;
  const e = eventFor(c, m, { ...d, address, video_url });
  if (!e) return new Response("Not found", { status: 404 });

  if (u.searchParams.get("as") === "ics") {
    return new Response(icsFor(e), {
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": `attachment; filename="${c.slug}-${m.number}.ics"`,
        "Cache-Control": "no-store",
      },
    });
  }
  if (u.searchParams.get("as") === "outlook") return Response.redirect(outlookCalendarUrl(e), 303);
  return Response.redirect(googleCalendarUrl(e), 303);
}
