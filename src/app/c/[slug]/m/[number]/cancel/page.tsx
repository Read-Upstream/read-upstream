import { Breadcrumbs, clubRoot, meetingCrumb } from "@/components/Breadcrumbs";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getChapter } from "@/lib/db";
import { organizerAccess } from "@/lib/organizer";
import { currentPerson } from "@/lib/members";
import { detailsFor } from "@/lib/meetings";
import { emailOn } from "@/lib/email";
import { recipientsFor } from "@/lib/club-email";
import { cancelEmail, cancelPlan } from "@/lib/cancel-meeting";
import { formatDate, isUndated, todayISO } from "@/lib/dates";
import { SITE } from "@/lib/site";
import { MeetingHeader } from "@/components/MeetingCard";
import { OrganizerGate } from "../../../organize/OrganizerGate";
import { CancelForm } from "./CancelForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Cancel a meeting", robots: { index: false, follow: false }, referrer: "no-referrer" };

/** Cancel one meeting, with an email to members the organizer reads and edits before sending (Jordan, 11 Dec). */
export default async function CancelMeetingPage({ params, searchParams }: PageProps<"/c/[slug]/m/[number]/cancel">) {
  const { slug, number } = await params;
  const { k } = await searchParams;
  const key = typeof k === "string" ? k : "";
  const [c, me] = await Promise.all([getChapter(slug), currentPerson()]);
  if (!c) notFound();
  const view = await organizerAccess(slug, key);
  if (!view) return <OrganizerGate slug={slug} tried={Boolean(key)} signedIn={Boolean(me)} />;

  const n = Number(number);
  const back = `/c/${slug}/m/${n}`;
  const plan = cancelPlan(view.chapter, n, todayISO());
  if ("error" in plan) {
    return (
      <div className="page py-10">
        <Breadcrumbs items={[clubRoot(true, slug), { label: c.name, href: `/c/${slug}` }, { label: `No. ${n}`, href: back }, { label: "Cancel" }]} />
        <h1 className="mt-4 text-heading">Cancel a meeting</h1>
        <p className="mt-3">{plan.error}</p>
      </div>
    );
  }
  const { m, next, bookTo } = plan;
  const d = (await detailsFor([m.id]))[m.id];
  const time = d.start_time ?? c.meeting_time;
  const place = c.virtual ? "online" : d.place ?? c.place;
  const recipients = me ? await recipientsFor(c.id, me.id) : { on: [], off: 0 };
  const draft = (keepBook: boolean) =>
    cancelEmail({ club: c.name, m, time, place: c.virtual ? null : place, next, keepBook, bookTo, sender: me?.name ?? "The organizer", clubUrl: `${SITE.url}/c/${slug}` });

  const bookLine =
    bookTo === "next" && next
      ? `Read ${m.book_title} at No. ${next.number}${isUndated(next.date) ? "" : ` (${formatDate(next.date, { year: false })})`} instead`
      : bookTo === "undated"
        ? `Keep ${m.book_title} for a new date`
        : null;

  return (
    <div className="page py-10">
      <Breadcrumbs items={[clubRoot(true, slug), { label: c.name, href: `/c/${slug}` }, meetingCrumb(slug, m), { label: "Cancel" }]} />
      <h1 className="mt-4 text-title">Cancel this meeting</h1>
      <div className="card mt-6 p-5">
        <MeetingHeader m={m} time={time} tz={c.virtual ? c.time_zone : null} />
      </div>
      <CancelForm
        slug={slug}
        k={key}
        number={m.number}
        bookLine={bookLine}
        bookTo={bookTo}
        withBook={draft(true)}
        withoutBook={draft(false)}
        after={
          bookTo === "undated"
            ? "It comes off the calendar. RSVPs are cleared."
            : next
              ? `It comes off the calendar, and the meetings after it move down a number. RSVPs for it are cleared.`
              : "It comes off the calendar. RSVPs for it are cleared."
        }
        undatedNote="It stays on the club page as “Date to be decided”, with its book, until you set a new date in Edit club. RSVPs are cleared."
        canEmail={emailOn() && Boolean(me)}
        emailNote={!emailOn() ? "Club emails aren't switched on for Read Upstream yet." : !me ? "Sign in to email the club, so replies come to your inbox." : null}
        count={recipients.on.length}
        off={recipients.off}
        replyTo={me?.email ?? null}
      />
    </div>
  );
}
