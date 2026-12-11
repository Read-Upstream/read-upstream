import type React from "react";
import Link from "next/link";
import { zoneShort } from "@/lib/where";
import { YourTime } from "@/components/YourTime";
import { EventRow } from "@/components/EventRow";
import { Cover } from "@/components/Cover";
import { RsvpSummary } from "@/components/RsvpSummary";
import { meetingDateLabel } from "@/lib/history";
import type { Answer, MeetingDetails } from "@/lib/meetings";
import type { Upcoming } from "@/lib/dashboard";
import type { ChapterWithMeetings, Meeting } from "@/lib/types";

const ANSWER: Record<Answer, string> = { yes: "You're coming", maybe: "You said maybe", no: "You can't make it" };

/** A club meeting in My Account's rows (Events and Book Club): date, book, club and place, and your answer. */
export function MeetingRow({
  club,
  c,
  m,
  d,
  answer,
  invited = false,
  organizer = false,
  next = null,
  dashboard,
  status,
  more,
}: {
  club: { slug: string; name: string };
  c: ChapterWithMeetings | null;
  m: Meeting;
  d?: MeetingDetails;
  answer?: Answer;
  invited?: boolean;
  organizer?: boolean;
  /** An organizer's view of this meeting: who's coming and what it still needs. */
  next?: Upcoming | null;
  /** Where the club's dashboard is, linked under an organizer's meeting. Left out on the dashboard itself. */
  dashboard?: string;
  /** In place of your RSVP answer, e.g. "You came" on a past meeting. */
  status?: string;
  /** More under the status, when there's no organizer view (e.g. a past meeting's "Mark who came"). */
  more?: React.ReactNode;
}) {
  // A time only when the day is set: a tentative date shows just its month.
  const time = m.date_precision === "day" ? d?.start_time ?? c?.meeting_time ?? null : null;
  const place = d?.place ?? c?.place;
  return (
    <EventRow
      href={`/c/${club.slug}/m/${m.number}`}
      art={<Cover src={m.book_cover_url} title={m.book_title ?? "Book to be chosen"} author={m.book_author} className="w-14" />}
      eyebrow={
        <>
          {invited ? "You're invited · " : ""}
          {meetingDateLabel(m)}
          {time ? `, ${time}` : ""}
          {c?.virtual && c.time_zone && time ? ` ${zoneShort(c.time_zone)}` : ""}
          {c?.virtual && c.time_zone && time ? <YourTime date={m.date} time={time} tz={c.time_zone} className="normal-case" /> : null}
        </>
      }
      title={m.book_title ?? "Book to be chosen"}
      sub={`${club.name}${c?.virtual ? " · Virtual" : place ? ` · ${place}` : c?.town ? ` · ${c.town}` : ""}`}
      status={status ?? (answer ? ANSWER[answer] : "RSVP now")}
      statusStrong={!status && !answer}
      manage={organizer ? { href: `/c/${club.slug}/organize`, label: "Edit" } : undefined}
      more={next ? <OrganizerNext n={next} dashboard={dashboard} /> : more}
    />
  );
}

/** Under a meeting you organize: who's coming, and what the meeting still needs. */
function OrganizerNext({ n, dashboard }: { n: Upcoming; dashboard?: string }) {
  return (
    <>
      <RsvpSummary rsvp={n.rsvp} />
      {n.missing.length > 0 && <p className="mt-2 text-sm font-semibold">Still needs {n.missing.join(", ")}</p>}
      {dashboard && (
        <p className="relative z-10 mt-2 text-sm">
          <Link href={dashboard} className="link">Club dashboard</Link>
        </p>
      )}
    </>
  );
}
