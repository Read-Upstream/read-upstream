import Link from "next/link";
import { clubRoot, meetingCrumb } from "@/components/Breadcrumbs";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { chapterPrivate, chapterForPage } from "@/lib/db";
import { videoLabel } from "@/lib/where";
import { currentPerson, membersOf, roleIn } from "@/lib/members";
import { attendanceRows, detailsFor, guestsFor, headCount, meetingAddress, myRsvps, publicReviewsFor, questionsFor, reviewsFor, rsvpsFor } from "@/lib/meetings";
import { isKidsClub, publicClub, takesNewMembers } from "@/lib/clubs";
import { isUndated, todayISO } from "@/lib/dates";
import { MeetingRecord, MeetingWhen } from "@/components/MeetingCard";
import { Cover } from "@/components/Cover";
import { VideoIcon } from "@/components/ClubIcons";
import { PlaceLines } from "@/components/PlaceLines";
import { CalendarButtons } from "@/components/CalendarButtons";
import { ReviewQuote } from "@/components/ReviewQuote";
import { storeLinksForTitle } from "@/lib/store-links";
import { bookPageForTitle } from "@/lib/club-books";
import { RecordClient } from "./RecordClient";
import { MeetingClient } from "./MeetingClient";
import { OpenRsvp } from "./OpenRsvp";
import { ShareableAddress } from "./ShareableAddress";
import { CopyShare } from "@/components/CopyShare";
import { shareMeta } from "@/lib/share";
import { OG_SIZE } from "@/lib/og";
import { SITE } from "@/lib/site";
import { meetingImageUrl, meetingKeyMatches, meetingWhenText, memberMeetingPath } from "@/lib/meeting-share";

import booksData from "@/data/books.json";
import { PageTitle } from "@/components/PageTitle";
import { WeightedVotingTip } from "@/components/WeightedVoting";
import { attendanceOf, isOpen, lineup, roundsOf } from "@/lib/picks";

/** Suggestions for the record's "next book" field. Kept on the server; only the titles go to the form. */
const TITLES = Array.from(new Set((booksData.books as { t: string }[]).map((b) => b.t))).sort();

export const dynamic = "force-dynamic";

/**
 * A link a member shared (src/lib/meeting-share.ts) previews with the day and time, first in the title because iMessage
 * shows only the title and the picture. Members get the same on the plain address, since a phone's own Share sends the
 * canonical address. Anyone else on the plain address gets the club's picture and no date.
 */
export async function generateMetadata({ params, searchParams }: PageProps<"/c/[slug]/m/[number]">): Promise<Metadata> {
  const [{ slug, number }, { s }] = await Promise.all([params, searchParams]);
  const [c, me] = await Promise.all([chapterForPage(slug).catch(() => null), currentPerson().catch(() => null)]);
  const m = c?.meetings.find((x) => x.number === Number(number));
  if (!c || !m) return {};
  const title = `${m.book_title ?? `No. ${m.number}`} · ${c.name}`;
  const path = memberMeetingPath(c, m);
  const shared = path && (meetingKeyMatches(c, m, s) || (me && (await roleIn(c.id, me.id).catch(() => null))));
  if (!shared) return { title, robots: { index: false } };
  const when = meetingWhenText(c, m, (await detailsFor([m.id]))[m.id].start_time);
  const meta = shareMeta({
    path,
    title: when ? `${when} · ${title}` : title,
    preview: [when, c.name].filter(Boolean).join(" · "),
    image: { url: meetingImageUrl(c, m, when), ...OG_SIZE, alt: [c.name, when, m.book_title].filter(Boolean).join(", ") },
    robots: { index: false },
  });
  return { ...meta, title };
}

export default async function MeetingPage({ params }: PageProps<"/c/[slug]/m/[number]">) {
  const { slug, number } = await params;
  const n = Number(number);
  const [club, me] = await Promise.all([chapterForPage(slug), currentPerson()]);
  const found = club?.meetings.find((x) => x.number === n);
  if (!club || !found) notFound();
  // The role, the meeting's details, the book's page and visitors' reviews come back in one round, not one after
  // another (Jordan, 12 Dec: clicks were slow). Reviews are fetched for everyone and used only for visitors.
  const [role, allDetails, bookPage, allPublicReviews] = await Promise.all([
    me ? roleIn(club.id, me.id) : null,
    detailsFor([found.id]),
    bookPageForTitle(found.book_title),
    publicReviewsFor([found.id]),
  ]);
  // Visitors see the month and the city; the venue and time are for members.
  const c = role ? club : publicClub(club);
  const m = c.meetings.find((x) => x.number === n)!;

  const today = todayISO();
  const past = m.date < today;
  const meetsToday = m.date === today;
  // "Today" is for members; visitors see only the month.
  const isToday = meetsToday && Boolean(role);
  const details = allDetails[m.id];
  const place = c.virtual || !role ? null : details.place ?? c.place;
  const time = role ? details.start_time ?? c.meeting_time : null;

  const member =
    me && role
      ? await (async () => {
          // Clubs with weighted representation voting: who proposes the options at this meeting, if it's the next one.
          const nextMeeting = c.meetings.find((x) => x.date >= today);
          const [rsvps, questions, members, attended, reviews, priv, own, guests, rounds, participation] = await Promise.all([
            rsvpsFor(m.id),
            questionsFor(m.id),
            membersOf(c.id),
            attendanceRows(m.id),
            reviewsFor(m.id),
            chapterPrivate(slug),
            meetingAddress(m.id),
            guestsFor(m.id),
            nextMeeting?.id === m.id ? roundsOf(c.id) : null,
            nextMeeting?.id === m.id ? attendanceOf(c.meetings.map((x) => x.id)) : null,
          ]);
          const proposing =
            priv?.bookPicking === "turns" && rounds && participation
              ? (() => {
                  const open = rounds.find(isOpen);
                  if (open) return open.status === "proposing" ? { up: members.find((x) => x.id === open.proposer_id)?.name ?? "A member", runnerUp: null, started: true } : null;
                  const l = lineup(c, members, rounds, participation);
                  return l ? { up: l.up.name, runnerUp: l.runnerUp?.name ?? null, started: false } : null;
                })()
              : null;
          const canRun = role === "organizer" || details.host_id === me.id;
          return {
            rsvps,
            questions: canRun ? questions : questions.filter((q) => !q.hidden || q.by_id === me.id),
            members: members.map((x) => ({ id: x.id, name: x.name })),
            attended: attended.map((r) => r.person_id),
            finishedMarked: attended.filter((r) => r.finished).map((r) => r.person_id),
            // Emails are for whoever runs the meeting; members see names only.
            guests: canRun ? guests : guests.map((g) => ({ name: g.name, email: null })),
            reviews,
            canRun,
            clubAddress: priv?.address ?? "",
            ownAddress: own?.address ?? "",
            virtual: Boolean(priv?.virtual),
            videoUrl: priv?.videoUrl ?? "",
            proposing,
          };
        })()
      : null;
  // A club taking new members: anyone signed in can answer, and yes or maybe joins them.
  const open = !role && takesNewMembers(c) ? { mine: me ? (await myRsvps(me.id, [m.id]))[m.id] ?? null : null } : null;
  const publicReviews = member ? [] : (allPublicReviews[m.id] ?? []).flatMap((r) => (r.text ? [{ ...r, text: r.text }] : []));
  const host = member?.members.find((x) => x.id === details.host_id) ?? null;
  const address = member && !c.virtual ? member.ownAddress || member.clubAddress : "";
  // Virtual clubs: the call link is for members only.
  const video = c.virtual && member ? details.video_url ?? (member.videoUrl || null) : null;
  // What a member shares: its preview shows the day and time. None for kids' and family clubs.
  const sharePath = role ? memberMeetingPath(club, found) : null;
  const index = c.meetings.findIndex((x) => x.id === m.id);
  const prev = c.meetings[index - 1];
  const next = c.meetings[index + 1];

  return (
    <div className="page py-10">
      {sharePath && <ShareableAddress path={sharePath} />}
      {/* When it is sits under the title, not in an eyebrow above it (Jordan, 11 Dec). */}
      <PageTitle
        crumbs={[clubRoot(Boolean(role), c.slug), { label: c.name, href: `/c/${c.slug}` }, meetingCrumb(c.slug, m, false)]}
        media={
          bookPage ? (
            // The cover opens the book's page (Jordan, 12 Dec).
            <Link href={bookPage} aria-label={`About ${m.book_title}`} className="shrink-0 self-start">
              <Cover src={m.book_cover_url} title={m.book_title ?? ""} author={m.book_author} className="w-24 sm:w-36" />
            </Link>
          ) : (
            <Cover
              src={m.book_cover_url}
              title={m.book_title ?? "Book to be chosen"}
              author={m.book_author}
              className="w-24 shrink-0 self-start sm:w-36"
            />
          )
        }
        title={m.book_title ?? "Book to be chosen"}
      >
          {m.book_author && <p className="serif mt-1 text-subheading text-fg-muted">{m.book_author}</p>}
          <MeetingWhen m={m} time={time} tz={c.virtual ? c.time_zone : null} prefix={isToday ? "Today" : undefined} className="mt-3 font-semibold" />
          {(place || host || address || c.virtual) && <ul className="mt-4 space-y-1.5">
            {(place || address) && (
              <li>
                <PlaceLines place={place} address={address} town={c.town} />
              </li>
            )}
            {c.virtual && (
              <li className="flex items-center gap-2">
                <VideoIcon size={22} />
                <span>
                  Virtual, by video call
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
          {role && !past && !isUndated(m.date) && (
            <CalendarButtons slug={c.slug} number={m.number} signedIn={Boolean(me)} dated={m.date_precision === "day"} className="mt-4" />
          )}
          {!past && (sharePath || (member?.canRun && !m.imported)) && (
            <div className="mt-4 flex flex-wrap gap-2">
              {sharePath && <CopyShare url={`${SITE.url}${sharePath}`} shareLabel="Share meeting" copyLabel="Copy meeting link" secondary />}
              {member?.canRun && !m.imported && (
                <Link href={`/c/${c.slug}/email`} className="btn-secondary">
                  Email the club
                </Link>
              )}
            </div>
          )}
      </PageTitle>

      {member?.proposing && (
        <section aria-labelledby="proposing" className="card mb-6 flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="min-w-0">
            <h2 id="proposing" className="flex items-center gap-1 text-subheading">
              {member.proposing.up} proposes the options for the next book <WeightedVotingTip />
            </h2>
            <p className="mt-1 text-sm text-fg-muted">
              {member.proposing.started
                ? "Their three books open for voting once they've chosen."
                : `${member.proposing.runnerUp ? `Runner-up: ${member.proposing.runnerUp}, if ${member.proposing.up} isn't here. ` : ""}Earned by meetings attended and books finished.`}
            </p>
          </div>
          <Link href={`/c/${c.slug}/pick`} className="btn-secondary">Book voting</Link>
        </section>
      )}
      {m.imported ? (
        <p className="card p-5 text-fg-muted">From the club&rsquo;s reading list before it moved to Read Upstream.</p>
      ) : member && me ? (
        <MeetingClient
          slug={c.slug}
          number={m.number}
          past={past}
          started={past || isToday}
          attended={member.attended}
          finishedMarked={member.finishedMarked}
          guests={member.guests}
          reviews={member.reviews}
          myId={me.id}
          myName={me.name}
          clubName={c.name}
          shareLinks={m.book_title ? storeLinksForTitle(m.book_title, m.book_author) : []}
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
      ) : open && !past ? (
        me ? (
          <OpenRsvp slug={c.slug} number={m.number} clubName={c.name} mine={open.mine} />
        ) : (
          <p className="card mt-6 p-5">
            {c.name} is taking new members.{" "}
            <Link href={`/c/${c.slug}/join`} className="link">Join and RSVP</Link>
          </p>
        )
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

      {role === "organizer" && !past && !m.imported && !m.notes && !m.results.members_rated && (
        <p className="mt-6 text-sm text-fg-muted">
          Can&rsquo;t go ahead? <Link href={`/c/${c.slug}/m/${m.number}/cancel`} className="link">Cancel this meeting</Link>
        </p>
      )}

      {(past || meetsToday) && !m.imported && (
        <section className="mt-8" aria-labelledby="record">
          <h2 id="record" className="text-heading">The record</h2>
          {member ? (
            // Members fill in the record right here, signed in. No codes, no separate page.
            <RecordClient slug={c.slug} number={m.number} initial={{ meeting: m, next: next ?? null }} meetingTime={time} titles={TITLES} />
          ) : (
            <div className="card mt-3 p-5">
              <MeetingRecord m={m} />
            </div>
          )}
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

      <nav className="mt-10 flex justify-between gap-4 pt-4 text-sm" aria-label="Other meetings">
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
