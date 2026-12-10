import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { chapterPrivate, getChapter } from "@/lib/db";
import { currentPerson, membersOf, openProposals, roleIn } from "@/lib/members";
import { isKidsClub } from "@/lib/clubs";
import { MemberArea } from "./MemberArea";
import { ClubSignup } from "./ClubSignup";
import { isUndated, todayISO } from "@/lib/dates";
import { MeetingHeader, MeetingRecord } from "@/components/MeetingCard";
import { RecordOpener } from "./RecordOpener";
import { CalendarButtons } from "@/components/CalendarButtons";
import { Cover } from "@/components/Cover";
import { Stars } from "@/components/Stars";
import { CopyShare } from "@/components/CopyShare";
import { AudienceIcon, CalendarIcon, PinIcon, ShelfIcon, VideoIcon } from "@/components/ClubIcons";
import { videoLabel, zoneShort } from "@/lib/where";
import { AUDIENCE_LABEL, cityOf } from "@/lib/clubs";
import { SITE } from "@/lib/site";
import { weeklyPicks } from "@/lib/switchups";
import { detailsFor, headCount, mapsUrl, meetingAddress, myRsvps, rsvpsFor } from "@/lib/meetings";
import Link from "next/link";
import { meetingDateLabel, monthLabel } from "@/lib/history";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/c/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const c = await getChapter(slug).catch(() => null);
  return c
    ? { title: c.name, description: `${c.name}: ${c.schedule ?? ""}${c.virtual ? ", online" : c.place ? ` at ${c.place}` : ""}.` }
    : {};
}

export default async function ChapterPage({ params, searchParams }: PageProps<"/c/[slug]">) {
  const { slug } = await params;
  const { joined } = await searchParams;
  const [c, me] = await Promise.all([getChapter(slug), currentPerson()]);
  if (!c) notFound();
  const role = me ? await roleIn(c.id, me.id) : null;
  const member =
    me && role
      ? await (async () => {
          const [priv, proposals, members] = await Promise.all([chapterPrivate(slug), openProposals(c.id), membersOf(c.id)]);
          const canInvite = role === "organizer" || priv?.whoCanInvite === "members";
          const picks = priv?.mix && priv.listed ? weeklyPicks(c, priv.mix) : [];
          return {
            proposals,
            count: members.length,
            inviteCode: canInvite ? priv?.inviteCode ?? null : null,
            voting: priv?.bookPicking === "vote",
            together: priv?.bookPicking === "group",
            picks,
            cap: priv?.proposalCap ?? null,
            videoUrl: priv?.videoUrl ?? null,
            address: priv?.address ?? null,
          };
        })()
      : null;

  const today = todayISO();
  const upcoming = c.meetings.filter((m) => m.date >= today);
  const next = upcoming[0];
  const later = upcoming.slice(1);
  const past = c.meetings.filter((m) => m.date < today).reverse();
  const tonight = next && next.date === today ? next : null;
  // Only offer the record once a meeting has happened (or is tonight).
  // Not for books pasted in from a club's old list.
  const recordable = tonight ?? (past[0] && !past[0].imported ? past[0] : null);
  const nextDetails = next ? (await detailsFor([next.id]))[next.id] : null;
  // Members only: where exactly the next meeting is.
  const nextAddress = next && member && !c.virtual ? (await meetingAddress(next.id))?.address ?? member.address : null;
  const nextRsvp =
    next && me && member
      ? await Promise.all([myRsvps(me.id, [next.id]), rsvpsFor(next.id)]).then(([mine, all]) => ({ mine: mine[next.id] ?? null, count: headCount(all) }))
      : null;
  const city = c.town ? cityOf(c.town) : null;
  const where = c.virtual
    ? `Meets online${c.town ? `, from ${c.town}` : ""}`
    : [c.place, city && c.place?.includes(city) ? null : c.town].filter(Boolean).join(", ");
  // Online clubs: this meeting's link, or the club's usual one. Members only.
  const nextVideo = c.virtual && member ? nextDetails?.video_url ?? member.videoUrl : null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="flex items-center gap-3">
        <AudienceIcon audience={c.audience} size={44} />
        <p className="eyebrow">
          Book club · {AUDIENCE_LABEL[c.audience]}
          {c.ages ? ` · ${c.ages}` : ""}
        </p>
      </div>
      <h1 className="mt-2 text-title">{c.name}</h1>
      {c.about && <p className="serif mt-2 text-subheading leading-snug">{c.about}</p>}
      <ul className="mt-4 space-y-1.5">
        {where && (
          <li className="flex items-center gap-2 text-lg">
            {c.virtual ? <VideoIcon size={22} /> : <PinIcon size={22} />}
            <span>{where}</span>
          </li>
        )}
        {c.schedule && (
          <li className="flex items-center gap-2">
            <CalendarIcon size={22} />
            <span>
              {c.schedule}
              {c.virtual && c.time_zone && c.meeting_time ? `, ${zoneShort(c.time_zone)} time` : ""}
            </span>
          </li>
        )}
        {c.founded && (
          <li className="flex items-center gap-2">
            <ShelfIcon size={22} />
            <span>Meeting since {monthLabel(c.founded)}</span>
          </li>
        )}
      </ul>

      {c.open_signup && !member && (
        <ClubSignup
          slug={c.slug}
          clubName={c.name}
          starts={c.meetings.some((m) => m.date < today) || !next || isUndated(next.date) ? null : meetingDateLabel(next, { weekday: false })}
        />
      )}

      {next && (
        <section className="card mt-8 p-5" aria-labelledby="next">
          <h2 id="next" className="mb-4 text-sm font-semibold">
            {tonight ? "Today" : "Next meeting"}
          </h2>
          <MeetingHeader m={next} time={nextDetails?.start_time ?? c.meeting_time} tz={c.virtual ? c.time_zone : null} big />
          {!c.virtual && nextDetails?.place && nextDetails.place !== c.place && (
            <p className="mt-3 flex items-center gap-2">
              <PinIcon size={20} />
              <span>{nextDetails.place}</span>
            </p>
          )}
          {nextAddress && (
            <p className="mt-3 flex items-center gap-2">
              <PinIcon size={20} />
              <a href={mapsUrl(nextAddress)} target="_blank" rel="noopener" className="link">{nextAddress}</a>
            </p>
          )}
          {nextRsvp && (
            <p className="mt-3 text-sm">
              {nextRsvp.mine === "yes" ? "You're coming." : nextRsvp.mine === "maybe" ? "You said maybe." : nextRsvp.mine === "no" ? "You can't make it." : "You haven't answered yet."}
              {nextRsvp.count.yes > 0 && <span className="text-fg-muted"> · {nextRsvp.count.yes} coming</span>}
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            {nextVideo && (
              <a href={nextVideo} target="_blank" rel="noopener noreferrer" className={`${tonight ? "btn-primary" : "btn-secondary"} gap-2`}>
                <VideoIcon size={20} />
                {videoLabel(nextVideo)}
              </a>
            )}
            <Link href={`/c/${c.slug}/m/${next.number}`} className={member && !(tonight && nextVideo) ? "btn-primary" : "btn-secondary"}>
              {member ? "RSVP and questions" : "Meeting details"}
            </Link>
            {!isUndated(next.date) && (
              <CalendarButtons slug={c.slug} number={next.number} signedIn={Boolean(me)} dated={next.date_precision === "day"} className="order-last mt-2" />
            )}
            <CopyShare
              url={`${SITE.url}/c/${c.slug}`}
              title={c.name}
              text={`Join us at ${c.name}${next.book_title ? `. We're reading ${next.book_title}` : ""}.`}
              shareLabel="Share this page"
              copyLabel="Copy page link"
              className="contents"
            />
          </div>
          {tonight && (tonight.results.members_rated > 0 || tonight.notes) ? (
            <div className="mt-5 border-t border-line pt-4">
              <MeetingRecord m={tonight} />
            </div>
          ) : null}
          {later.length > 0 && (
            <p className="mt-4 border-t border-line pt-3 text-sm text-fg-muted">
              Then:{" "}
              {later
                .map((m) => `No. ${m.number}, ${m.book_title ?? "book to be chosen"}`)
                .join(" · ")}
            </p>
          )}
        </section>
      )}

      {recordable && <RecordOpener member={Boolean(role)} slug={c.slug} number={recordable.number} label={tonight ? "Fill in today’s record" : `Fill in the record for No. ${recordable.number}`} />}

      {!next && c.meetings.length === 0 && (
        <section className="card mt-8 p-5">
          <p className="serif text-subheading">The first meeting is being planned.</p>
          <p className="mt-1 text-fg-muted">Check back soon for the date and the first book.</p>
        </section>
      )}

      {past.length > 0 && (
        <section className="mt-10" aria-labelledby="shelf">
          <div className="flex items-center gap-2">
            <ShelfIcon size={26} />
            <h2 id="shelf" className="text-heading">Our shelf</h2>
            <span className="text-fg-muted">· {past.length} {past.length === 1 ? "book" : "books"}</span>
          </div>
          <ol className="mt-4 flex gap-4 overflow-x-auto border-b-4 border-fg/80 pb-3">
            {past.map((m) => (
              <li key={m.id} className="w-24 shrink-0">
                <a href={`#m${m.number}`} className="block no-underline">
                  <Cover src={m.book_cover_url} title={m.book_title ?? "Untitled"} author={m.book_author} className="w-full text-[8px]" />
                  <p className="mt-1 line-clamp-2 text-sm leading-tight font-semibold text-fg">{m.book_title}</p>
                  {m.results.avg_stars || m.club_rating ? (
                    <Stars value={(m.results.avg_stars || m.club_rating) as number} label={`${m.results.avg_stars || m.club_rating} out of 5 stars`} />
                  ) : (
                    <p className="text-xs text-fg-muted">No. {m.number}</p>
                  )}
                </a>
              </li>
            ))}
          </ol>
        </section>
      )}

      {me && member && (
        <MemberArea
          slug={c.slug}
          clubName={c.name}
          proposals={member.proposals}
          myId={me.id}
          isOrganizer={role === "organizer"}
          inviteCode={member.inviteCode}
          forKids={isKidsClub(c.audience)}
          memberCount={member.count}
          joined={joined === "1"}
          voting={member.voting}
          together={member.together}
          picks={member.picks}
          cap={member.cap}
        />
      )}

      <div className="mt-10 grid gap-8 sm:grid-cols-2">
        {c.criteria.length > 0 && <section aria-labelledby="criteria">
          <h2 id="criteria" className="text-heading">How we choose books</h2>
          <ul className="mt-3 space-y-2">
            {c.criteria.map((x) => (
              <li key={x} className="flex gap-2">
                <span aria-hidden="true" className="mt-2.5 h-0.5 w-3 shrink-0 bg-accent" />
                <span>{x}</span>
              </li>
            ))}
          </ul>
        </section>}
        {c.format.length > 0 && <section aria-labelledby="format">
          <h2 id="format" className="text-heading">How a meeting runs</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5">
            {c.format.map((x) => <li key={x}>{x}</li>)}
          </ol>
        </section>}
      </div>

      <section className="mt-12" aria-labelledby="past">
        <h2 id="past" className="text-heading">What we&rsquo;ve read</h2>
        {past.length === 0 && <p className="mt-3 text-fg-muted">Our first meeting is coming up.</p>}
        <ol className="mt-4 space-y-4">
          {past.map((m) =>
            m.imported && !m.notes && !m.results.members_rated ? (
              // From the club's old list: one compact line.
              <li key={m.id} id={`m${m.number}`} className="flex scroll-mt-4 items-center gap-4 border-b border-line pb-4">
                <Cover src={m.book_cover_url} title={m.book_title ?? "Untitled"} author={m.book_author} className="w-12 shrink-0 text-[6px]" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-fg-muted">
                    No. {m.number}
                    {meetingDateLabel(m, { weekday: false }) ? ` · ${meetingDateLabel(m, { weekday: false })}` : ""}
                  </p>
                  <p className="serif text-lg leading-tight">{m.book_title}</p>
                  {m.book_author && <p className="text-sm text-fg-muted">{m.book_author}</p>}
                </div>
                {m.club_rating ? <Stars value={m.club_rating} size={16} label={`The club rated it ${m.club_rating} out of 5 stars`} /> : null}
              </li>
            ) : (
              <li key={m.id} id={`m${m.number}`} className="card scroll-mt-4 p-5">
                <Link href={`/c/${c.slug}/m/${m.number}`} className="block no-underline text-fg hover:opacity-80">
                  <MeetingHeader m={m} />
                </Link>
                <div className="mt-4 border-t border-line pt-4">
                  <MeetingRecord m={m} />
                </div>
              </li>
            ),
          )}
        </ol>
      </section>
      {past.length > 0 && (
        <p className="mt-8 text-sm text-fg-muted">
          <a href={`/c/${c.slug}/download`} className="link">Download our record</a> (a spreadsheet file
          of every meeting) · <a href="/clubs" className="link">What other clubs are reading</a>
        </p>
      )}
      {!member && (
        <p className="mt-12 border-t border-line pt-4 text-sm text-fg-muted">
          {me ? (
            <>Want to join? Ask a member for an invite link.</>
          ) : (
            <>
              Member? <a href={`/signin?next=/c/${c.slug}`} className="link">Sign in</a>
            </>
          )}{" "}
          · Running this club? <a href={`/c/${c.slug}/organize`} className="link">Organizer tools</a>
        </p>
      )}
    </div>
  );
}
