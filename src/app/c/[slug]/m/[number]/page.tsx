import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { chapterPrivate, getChapter } from "@/lib/db";
import { videoLabel } from "@/lib/where";
import { currentPerson, membersOf, roleIn } from "@/lib/members";
import { attendanceFor, detailsFor, headCount, mapsUrl, meetingAddress, publicReviewsFor, questionsFor, reviewsFor, rsvpsFor } from "@/lib/meetings";
import { isKidsClub } from "@/lib/clubs";
import { isUndated, todayISO } from "@/lib/dates";
import { MeetingHeader, MeetingRecord } from "@/components/MeetingCard";
import { PinIcon, VideoIcon } from "@/components/ClubIcons";
import { CalendarButtons } from "@/components/CalendarButtons";
import { ReviewQuote } from "@/components/ReviewQuote";
import { RecordOpener } from "../../RecordOpener";
import { MeetingClient } from "./MeetingClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/c/[slug]/m/[number]">): Promise<Metadata> {
  const { slug, number } = await params;
  const c = await getChapter(slug).catch(() => null);
  const m = c?.meetings.find((x) => x.number === Number(number));
  return c && m ? { title: `${m.book_title ?? `No. ${m.number}`} · ${c.name}`, robots: { index: false } } : {};
}

export default async function MeetingPage({ params }: PageProps<"/c/[slug]/m/[number]">) {
  const { slug, number } = await params;
  const n = Number(number);
  const [c, me] = await Promise.all([getChapter(slug), currentPerson()]);
  const m = c?.meetings.find((x) => x.number === n);
  if (!c || !m) notFound();

  const today = todayISO();
  const past = m.date < today;
  const isToday = m.date === today;
  const details = (await detailsFor([m.id]))[m.id];
  const role = me ? await roleIn(c.id, me.id) : null;
  const place = c.virtual ? null : details.place ?? c.place;
  const time = details.start_time ?? c.meeting_time;

  const member =
    me && role
      ? await (async () => {
          const [rsvps, questions, members, attended, reviews, priv, own] = await Promise.all([
            rsvpsFor(m.id),
            questionsFor(m.id),
            membersOf(c.id),
            attendanceFor(m.id),
            reviewsFor(m.id),
            chapterPrivate(slug),
            meetingAddress(m.id),
          ]);
          const canRun = role === "organizer" || details.host_id === me.id;
          return {
            rsvps,
            questions: canRun ? questions : questions.filter((q) => !q.hidden || q.by_id === me.id),
            members: members.map((x) => ({ id: x.id, name: x.name })),
            attended,
            reviews,
            canRun,
            clubAddress: priv?.address ?? "",
            ownAddress: own?.address ?? "",
            virtual: Boolean(priv?.virtual),
            videoUrl: priv?.videoUrl ?? "",
          };
        })()
      : null;
  const publicReviews = member ? [] : (await publicReviewsFor([m.id]))[m.id] ?? [];
  const host = member?.members.find((x) => x.id === details.host_id) ?? null;
  const address = member && !c.virtual ? member.ownAddress || member.clubAddress : "";
  // Online clubs: the call link is for members only.
  const video = c.virtual && member ? details.video_url ?? (member.videoUrl || null) : null;
  const index = c.meetings.findIndex((x) => x.id === m.id);
  const prev = c.meetings[index - 1];
  const next = c.meetings[index + 1];

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link href={`/c/${c.slug}`} className="text-sm font-semibold text-fg underline">
        ‹ {c.name}
      </Link>
      <p className="eyebrow mt-4">{past ? "Past meeting" : isToday ? "Today" : "Upcoming meeting"}</p>

      <section className="card mt-2 p-5">
        <MeetingHeader m={m} time={time} tz={c.virtual ? c.time_zone : null} big />
        {(place || host || address || c.virtual) && <ul className="mt-4 space-y-1.5">
          {place && (
            <li className="flex items-center gap-2">
              <PinIcon size={22} />
              <span>{place}</span>
            </li>
          )}
          {address && (
            <li className="flex items-center gap-2">
              <PinIcon size={22} />
              <a href={mapsUrl(address)} target="_blank" rel="noopener" className="link">{address}</a>
            </li>
          )}
          {c.virtual && (
            <li className="flex items-center gap-2">
              <VideoIcon size={22} />
              <span>
                Online, by video call
                {!role && !past && <span className="text-fg-muted"> · Members get the link</span>}
              </span>
            </li>
          )}
          {host && <li className="text-sm text-fg-muted">Hosted by {host.name}</li>}
        </ul>}
        {video && !past && (
          <a href={video} target="_blank" rel="noopener noreferrer" className={`${isToday ? "btn-primary" : "btn-secondary"} mt-4 mr-2 gap-2`}>
            <VideoIcon size={20} />
            {videoLabel(video)}
          </a>
        )}
        {c.virtual && role && !video && !past && (
          <p className="mt-4 text-sm text-fg-muted">The video link isn&rsquo;t set yet. Ask the organizer to add it.</p>
        )}
        {!past && !isUndated(m.date) && (
          <CalendarButtons slug={c.slug} number={m.number} signedIn={Boolean(me)} dated={m.date_precision === "day"} className="mt-4" />
        )}
        {!past && member?.canRun && !m.imported && (
          <Link href={`/c/${c.slug}/email`} className="btn-secondary ml-2 mt-4">
            Email the club
          </Link>
        )}
      </section>

      {m.imported ? (
        <p className="card mt-6 p-5 text-fg-muted">From the club&rsquo;s reading list before it moved to Read Upstream.</p>
      ) : member && me ? (
        <MeetingClient
          slug={c.slug}
          number={m.number}
          past={past}
          started={past || isToday}
          attended={member.attended}
          reviews={member.reviews}
          myId={me.id}
          myName={me.name}
          clubName={c.name}
          canRun={member.canRun}
          isOrganizer={role === "organizer"}
          forFamilies={isKidsClub(c.audience)}
          rsvps={member.rsvps}
          count={headCount(member.rsvps)}
          questions={member.questions}
          members={member.members}
          details={{ place: details.place ?? "", start_time: details.start_time ?? "", host_id: details.host_id, address: member.ownAddress, video_url: details.video_url ?? "" }}
          defaults={{ place: c.place ?? "", time: c.meeting_time ?? "", address: member.clubAddress, virtual: c.virtual, video_url: member.videoUrl }}
        />
      ) : (
        <p className="card mt-6 p-5">
          Members RSVP and add discussion questions here.{" "}
          {me ? (
            <>Ask a member for an invite link to join.</>
          ) : (
            <Link href={`/signin?next=/c/${c.slug}/m/${m.number}`} className="link">
              Sign in
            </Link>
          )}
        </p>
      )}

      {(past || isToday) && !m.imported && (
        <section className="mt-8" aria-labelledby="record">
          <h2 id="record" className="text-heading">The record</h2>
          <div className="card mt-3 p-5">
            <MeetingRecord m={m} />
          </div>
          <RecordOpener member={Boolean(role)} slug={c.slug} number={m.number} label={isToday ? "Fill in today’s record" : "Fill in the record"} />
        </section>
      )}

      {!member && publicReviews.length > 0 && (
        <section className="mt-8" aria-labelledby="said">
          <h2 id="said" className="text-heading">What members said</h2>
          <ul className="card mt-3 space-y-5 p-5">
            {publicReviews.map((r, i) => (
              <li key={i}>
                <ReviewQuote r={{ ...r, club: c.name }} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <nav className="mt-10 flex justify-between gap-4 border-t border-line pt-4 text-sm" aria-label="Other meetings">
        {prev ? (
          <Link href={`/c/${c.slug}/m/${prev.number}`} className="link">
            ‹ No. {prev.number}
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link href={`/c/${c.slug}/m/${next.number}`} className="link">
            No. {next.number} ›
          </Link>
        )}
      </nav>
    </div>
  );
}
