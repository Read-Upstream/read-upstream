import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { chapterPrivate, getChapter } from "@/lib/db";
import { videoLabel } from "@/lib/where";
import { currentPerson, membersOf, roleIn } from "@/lib/members";
import { STARTER_QUESTIONS, attendanceFor, detailsFor, headCount, questionsFor, reviewsFor, rsvpsFor } from "@/lib/meetings";
import { isKidsClub } from "@/lib/clubs";
import { isUndated, todayISO } from "@/lib/dates";
import { MeetingHeader, MeetingRecord } from "@/components/MeetingCard";
import { CalendarIcon, PinIcon, VideoIcon } from "@/components/ClubIcons";
import { RecordOpener } from "../../RecordOpener";
import { MeetingClient } from "./MeetingClient";
import { bookByTitle, slugify } from "@/lib/books";
import { guideFor } from "@/data/book-guides";

/** Question starters: the book's own guide questions when it has a guide, otherwise general ones. */
function startersFor(title: string | null): string[] {
  if (!title) return STARTER_QUESTIONS;
  const g = guideFor(bookByTitle(title)?.slug ?? slugify(title));
  if (!g) return STARTER_QUESTIONS;
  const big = g.discussion.find((d) => d.title === "The big questions")?.questions ?? [];
  const home = g.discussion.find((d) => d.title === "Closer to home")?.questions ?? [];
  const picked = [...big.slice(0, 3), ...home.slice(0, 2)];
  return picked.length ? picked : STARTER_QUESTIONS;
}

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
  // Online clubs: the call link is for members only.
  const video = c.virtual && role ? details.video_url ?? (await chapterPrivate(slug))?.videoUrl ?? null : null;

  const member =
    me && role
      ? await (async () => {
          const [rsvps, questions, members, attended, reviews] = await Promise.all([
            rsvpsFor(m.id),
            questionsFor(m.id),
            membersOf(c.id),
            attendanceFor(m.id),
            reviewsFor(m.id),
          ]);
          const canRun = role === "organizer" || details.host_id === me.id;
          return {
            rsvps,
            questions: canRun ? questions : questions.filter((q) => !q.hidden || q.by_id === me.id),
            members: members.map((x) => ({ id: x.id, name: x.name })),
            attended,
            reviews,
            canRun,
          };
        })()
      : null;
  const host = member?.members.find((x) => x.id === details.host_id) ?? null;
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
        {(place || host || c.virtual) && <ul className="mt-4 space-y-1.5">
          {place && (
            <li className="flex items-center gap-2">
              <PinIcon size={22} />
              <span>{place}</span>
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
          <a href={`/c/${c.slug}/m/${m.number}/calendar`} className="btn-secondary mt-4 gap-2">
            <CalendarIcon size={20} />
            Add to calendar
          </a>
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
          canRun={member.canRun}
          isOrganizer={role === "organizer"}
          forFamilies={isKidsClub(c.audience)}
          rsvps={member.rsvps}
          count={headCount(member.rsvps)}
          questions={member.questions}
          starters={startersFor(m.book_title)}
          members={member.members}
          details={{ place: details.place ?? "", start_time: details.start_time ?? "", host_id: details.host_id, video_url: details.video_url ?? "" }}
          defaults={{ place: c.place ?? "", time: c.meeting_time ?? "", video_url: c.virtual ? (await chapterPrivate(slug))?.videoUrl ?? "" : "" }}
          virtual={c.virtual}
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
          <RecordOpener slug={c.slug} number={m.number} label={isToday ? "Fill in today’s record" : "Fill in the record"} />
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
