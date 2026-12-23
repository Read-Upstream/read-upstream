import type { ReactNode } from "react";
import type { Take } from "@/lib/meetings";
import Link from "next/link";
import { clubRoot } from "@/components/Breadcrumbs";
import { ClubSignup } from "./ClubSignup";
import { isUndated, todayISO } from "@/lib/dates";
import { MeetingHeader, MeetingRecord } from "@/components/MeetingCard";
import { CalendarButtons } from "@/components/CalendarButtons";
import { Cover } from "@/components/Cover";
import { Stars } from "@/components/Stars";
import { CopyShare } from "@/components/CopyShare";
import { IconEdit } from "@/components/Icons";
import { HomeScreenSteps } from "@/components/HomeScreenSteps";
import { AudienceIcon, CalendarIcon, MembersIcon, PinIcon, RecordIcon, ShelfIcon, VideoIcon } from "@/components/ClubIcons";
import { initials } from "@/lib/names";
import { videoLabel, zoneShort } from "@/lib/where";
import { AUDIENCE_LABEL, MEMBERS_SEE_WHERE, cityOf, forEveryone, hidesWhere, nextSession, nothingPlanned, placeName, rsvpable, publicClub, publicWhere, takesNewMembers } from "@/lib/clubs";
import { PlaceLines } from "@/components/PlaceLines";
import { SITE } from "@/lib/site";
import { meetingDateLabel, monthLabel, publicDateLabel } from "@/lib/history";
import { BookCarousel } from "@/components/BookCarousel";
import { ClubCharts } from "./ClubCharts";
import type { MeetingDetails } from "@/lib/meetings";
import type { Member } from "@/lib/members";
import type { ChapterWithMeetings } from "@/lib/types";
import { PageTitle } from "@/components/PageTitle";

/**
 * The club page itself, with its data passed in. The route (page.tsx) loads the data and renders this;
 * the homepage renders the same component for Provo inside a DemoPhone, so the demo is always the real page.
 * Keep it free of data loading and cookies, so the homepage can stay cached.
 */
export type ClubPageViewProps = {
  c: ChapterWithMeetings;
  /** Someone is signed in (any club). */
  signedIn: boolean;
  /** Their role in this club, if any. */
  role: string | null;
  /** Members-only details. Null for visitors. */
  member: { videoUrl: string | null; address: string | null; inviteCode?: string | null; members?: Member[] } | null;
  /** How many members the club has. Everyone sees the count; only members see the names (Jordan, 12 Dec). */
  memberCount?: number;
  /** The signed-in person, to mark "you" in the member list. */
  myId?: string | null;
  /** Time and place details for the next meeting. */
  nextDetails: MeetingDetails | null;
  /** Members only: where exactly the next meeting is. */
  nextAddress: string | null;
  nextRsvp: { mine: string | null; count: { yes: number } } | null;
  /** What members who finished each past book thought (takesFor). */
  takes?: Record<string, Take[]>;
  /** The members' area (proposals, invites). Rendered by the route, which has the person. */
  memberArea?: ReactNode;
  /** Just joined: show how to put Read Upstream on the home screen, at the very bottom. */
  homeScreen?: boolean;
  /** The homepage demo: no add to calendar (it shows only the month, so the buttons would sit there greyed out),
   *  and the invite button a phone gets (Share invite link) even on a computer. */
  demo?: boolean;
};

export function ClubPageView({ c: club, signedIn, role, member, memberCount = 0, myId = null, nextDetails: details, nextAddress, nextRsvp, memberArea, homeScreen = false, demo = false, takes }: ClubPageViewProps) {
  // Visitors see the city and the month; the venue, schedule and times are for members.
  const c = member ? club : publicClub(club);
  const hidden = !member && hidesWhere(club);
  const nextDetails = member ? details : null;
  const today = todayISO();
  const upcoming = c.meetings.filter((m) => m.date >= today);
  const next = upcoming[0];
  const later = upcoming.slice(1);
  const past = c.meetings.filter((m) => m.date < today).reverse();
  const today_ = next && next.date === today ? next : null;
  // The "Today" card is for members; visitors only see the month.
  const tonight = member ? today_ : null;
  // Only offer the record once a meeting has happened (or is today: it's filled in at the meeting).
  // Not for books pasted in from a club's old list.
  const recordable = today_ ?? (past[0] && !past[0].imported ? past[0] : null);
  const city = c.town ? cityOf(c.town) : null;
  const where = c.virtual || !c.place ? publicWhere(c) : [c.place, city && c.place.includes(city) ? null : c.town].filter(Boolean).join(", ");
  const placeLine = !c.virtual && c.place ? { name: placeName(c.place, c.town), town: c.town } : null;
  // Virtual clubs: this meeting's link, or the club's usual one. Members only.
  const nextVideo = c.virtual && member ? nextDetails?.video_url ?? member.videoUrl : null;

  return (
    <div className="@container page py-10">
      {/* Organizers get Edit club on the title's row; the "You organize this club" banner is gone (Jordan, 11 Dec).
          What kind of club it is sits under the name, not in an eyebrow above it (Jordan, 11 Dec). */}
      <PageTitle
        crumbs={demo ? undefined : [clubRoot(Boolean(role), c.slug), { label: c.name }]}
        icon={<AudienceIcon audience={c.audience} size={44} />}
        title={c.name}
        action={role === "organizer" && !demo && (
          <Link href={`/c/${c.slug}/organize`} className="btn-secondary btn-sm shrink-0">
            <IconEdit />Edit club
          </Link>
        )}
      >
      <p className="mt-2 text-fg-muted">
        Book club · {AUDIENCE_LABEL[c.audience]}
        {c.ages ? ` · ${c.ages}` : ""}
      </p>
      {c.about && <p className="serif mt-2 text-subheading leading-snug">{c.about}</p>}
      <ul className="mt-4 space-y-1.5">
        {where && (
          <li className="flex items-center gap-2">
            {c.virtual ? <VideoIcon size={22} /> : <PinIcon size={22} />}
            {/* The place's name in the serif, apart from the schedule lines under it; the town after it,
                quieter, since visitors see no address and the club's name leaves the town out. */}
            {placeLine ? (
              <span>
                <span className="serif text-subheading">{placeLine.name}</span>
                {placeLine.town && <span className="text-fg-muted"> · {placeLine.town}</span>}
              </span>
            ) : (
              <span className="text-base">{where}</span>
            )}
          </li>
        )}
        {hidden && (
          <li className="flex items-center gap-2">
            <PinIcon size={22} />
            <span>{MEMBERS_SEE_WHERE}</span>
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
        {/* David Evans's norm, if the club turns it on in Edit club (Jordan, 14 Dec). */}
        {c.spoilers_ok && (
          <li className="flex items-center gap-2">
            <RecordIcon size={22} />
            <span>Come even if you didn&rsquo;t finish the book. Spoilers are allowed.</span>
          </li>
        )}
        {/* Above the fold for everyone (Jordan, 12 Dec). Members can jump to who's in; visitors get the number only. */}
        {memberCount > 0 && (
          <li className="flex items-center gap-2">
            <MembersIcon size={22} />
            {member?.members?.length ? (
              <a href="#members" className="link">{memberCount} {memberCount === 1 ? "member" : "members"}</a>
            ) : (
              <span>{memberCount} {memberCount === 1 ? "member" : "members"}</span>
            )}
          </li>
        )}
      </ul>
      </PageTitle>
      {/* Members who may invite get one button up here, by what the club is (Jordan, 10 Dec). */}
      {member?.inviteCode && (
        <CopyShare
          url={`${SITE.url}/c/${c.slug}/join?i=${encodeURIComponent(member.inviteCode)}`}
          shareLabel="Share invite link"
          copyLabel="Copy invite link"
          asPhone={demo}
          secondary
          className="mt-4"
        />
      )}

      {/* Taking new members: visitors join and RSVP to the next session in one step (Jordan, 12 Dec). */}
      {takesNewMembers(club) && !member && !demo ? (
        <JoinCard club={club} />
      ) : c.open_signup && !member && (
        <ClubSignup
          slug={c.slug}
          clubName={c.name}
          starts={c.meetings.some((m) => m.date < today) || !next || isUndated(next.date) ? null : meetingDateLabel(next, { weekday: false })}
        />
      )}

      {next && (
        <section className="card-link relative mt-8 p-5" aria-labelledby="next">
          {/* The whole card opens the meeting's page (Jordan, 16 Dec): a link stretched over it, under the card's
              own links and buttons, which sit above it with relative z-10. */}
          <Link href={`/c/${c.slug}/m/${next.number}`} className="absolute inset-0 rounded-[inherit]" aria-label={`Open meeting No. ${next.number}`} tabIndex={-1} />
          <h2 id="next" className="mb-4 text-subheading">
            {tonight ? "Today" : "Next meeting"}
          </h2>
          {/* Two columns once there's room (Jordan, 11 Dec): the book and where on the left; whether you're
              coming, RSVP and Add to calendar on the right. A phone stacks them as before. */}
          <div className="grid gap-5 @2xl:grid-cols-[minmax(0,1fr)_auto] @2xl:gap-8">
            <MeetingHeader m={next} time={nextDetails?.start_time ?? c.meeting_time} tz={c.virtual ? c.time_zone : null} big href={`/c/${c.slug}/m/${next.number}`}>
              <PlaceLines
                place={!c.virtual && nextDetails?.place && nextDetails.place !== c.place ? nextDetails.place : null}
                address={nextAddress}
                town={c.town}
                size={20}
                className="relative z-10 mt-3"
              />
            </MeetingHeader>
            <div className="@2xl:min-w-64">
              {nextRsvp && (
                <p className="text-sm">
                  {nextRsvp.mine === "yes" ? "You're coming." : nextRsvp.mine === "maybe" ? "You said maybe." : nextRsvp.mine === "no" ? "You can't make it." : "You haven't given your RSVP yet."}
                  {nextRsvp.count.yes > 0 && <span className="text-fg-muted"> · {nextRsvp.count.yes} coming</span>}
                </p>
              )}
              <div className={`${nextRsvp ? "mt-3" : ""} relative z-10 flex flex-wrap gap-2`}>
                {nextVideo && (
                  <a href={nextVideo} target="_blank" rel="noopener noreferrer" className={`${tonight ? "btn-primary" : "btn-secondary"} gap-2`}>
                    <VideoIcon size={20} />
                    {videoLabel(nextVideo)}
                  </a>
                )}
                <Link href={`/c/${c.slug}/m/${next.number}`} className={member && !(tonight && nextVideo) ? "btn-primary" : "btn-secondary"}>
                  {member ? "RSVP" : "Meeting details"}
                </Link>
              </div>
              {member && !demo && !isUndated(next.date) && (
                <CalendarButtons slug={c.slug} number={next.number} signedIn={signedIn} dated={next.date_precision === "day"} className="relative z-10 mt-4" />
              )}
            </div>
          </div>
          {tonight && (tonight.results.members_rated > 0 || tonight.notes) ? (
            <div className="relative z-10 mt-5 pt-4">
              <MeetingRecord m={tonight} />
            </div>
          ) : null}
          {later.length > 0 && (
            <p className="mt-5 text-sm text-fg-muted">
              Then:{" "}
              {later
                .map((m) => `No. ${m.number}, ${m.book_title ?? "book to be chosen"}`)
                .join(" · ")}
            </p>
          )}
        </section>
      )}

      {/* Members fill in the record on the meeting page, signed in. Visitors aren't asked for anything. */}
      {recordable && role && (
        <Link href={`/c/${c.slug}/m/${recordable.number}#record`} className="btn-primary mt-4 w-full">
          {today_ ? "Fill in today’s record" : `Fill in the record for No. ${recordable.number}`}
        </Link>
      )}

      {!next && nothingPlanned(c, today) && (
        <section className="card mt-8 p-5" aria-labelledby="next">
          <h2 id="next" className="text-subheading">No meeting planned right now</h2>
          <p className="mt-1 text-fg-muted">The next meeting will show here once it&rsquo;s set.</p>
        </section>
      )}

      {!next && c.meetings.length === 0 && !nothingPlanned(c, today) && (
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
          <div className="mt-4">
            <BookCarousel
              label="Our shelf"
              center={0}
              books={past.map((m) => ({
                t: m.book_title ?? "Untitled",
                a: m.book_author ?? "",
                src: m.book_cover_url,
                href: `#m${m.number}`,
                rating: m.results.avg_stars || m.club_rating || null,
                note: [`No. ${m.number}`, publicDateLabel(m)].filter(Boolean).join(" · "),
              }))}
            />
          </div>
        </section>
      )}

      {memberArea}

      {member?.members?.length ? <Members members={member.members} myId={myId} /> : null}

      <ClubCharts past={past} since={c.founded ?? past[past.length - 1]?.date ?? null} />

      <div className="mt-10 grid gap-8 @xl:grid-cols-2">
        {c.criteria.length > 0 && <section aria-labelledby="criteria">
          <h2 id="criteria" className="text-heading">How we choose books</h2>
          <ul className="list-fish mt-3 space-y-2">
            {c.criteria.map((x) => <li key={x}>{x}</li>)}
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
              <li key={m.id} id={`m${m.number}`} className="flex scroll-mt-4 items-center gap-4 pb-4">
                <Cover src={m.book_cover_url} title={m.book_title ?? "Untitled"} author={m.book_author} className="w-12 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-fg-muted">
                    No. {m.number}
                    {meetingDateLabel(m, { weekday: false }) ? ` · ${meetingDateLabel(m, { weekday: false })}` : ""}
                  </p>
                  <p className="serif text-subheading leading-tight">{m.book_title}</p>
                  {m.book_author && <p className="text-sm text-fg-muted">{m.book_author}</p>}
                </div>
                {m.club_rating ? <Stars value={m.club_rating} size={16} label={`The club rated it ${m.club_rating} out of 5`} /> : null}
              </li>
            ) : (
              <li key={m.id} id={`m${m.number}`} className="card scroll-mt-4 p-5">
                <Link href={`/c/${c.slug}/m/${m.number}`} className="block no-underline text-fg hover:opacity-80">
                  <MeetingHeader m={m} />
                </Link>
                <div className="mt-4 pt-4">
                  <MeetingRecord m={m} />
                  {takes?.[m.id]?.length ? <Takes takes={takes[m.id]} /> : null}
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
      {/* At the very bottom, below What we've read (Jordan, 10 Dec). */}
      {homeScreen && (
        <div className="mt-12">
          <HomeScreenSteps compact />
        </div>
      )}
      {!member && (
        <p className="mt-12 pt-4 text-sm text-fg-muted">
          {signedIn ? (
            <>Want to join? Ask a member for an invite link.</>
          ) : (
            <>
              Member? <a href={`/signin?next=/c/${c.slug}`} className="link">Sign in</a>
            </>
          )}{" "}
          · Running this club? <a href={`/c/${c.slug}/organize`} className="link">Edit club</a>
        </p>
      )}
    </div>
  );
}

/**
 * Who's in the club, for its signed-in members only (Jordan, 12 Dec). Visitors see the count, never names: the
 * sign-up form promises "Members of your clubs see this", and a kids' club's list would say which families have kids.
 * Each name shows as that member chose (first name and last initial, or as typed). Never an email.
 */
function Members({ members, myId }: { members: Member[]; myId: string | null }) {
  return (
    <section id="members" className="mt-10 scroll-mt-20" aria-labelledby="members-h">
      <div className="flex items-center gap-2">
        <MembersIcon size={26} />
        <h2 id="members-h" className="text-heading">Members</h2>
        <span className="text-fg-muted">· {members.length}</span>
      </div>
      <ul className="mt-4 grid gap-x-6 gap-y-4 @xl:grid-cols-2 @4xl:grid-cols-3">
        {members.map((m) => (
          <li key={m.id} className="flex items-center gap-3">
            <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-fg text-xs font-semibold text-page">
              {initials(m.name)}
            </span>
            <span className="min-w-0">
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="font-semibold">{m.name}</span>
                {m.id === myId && <span className="text-fg-muted">(you)</span>}
                {m.role === "organizer" && <span className="badge">Organizer</span>}
              </span>
              <span className="block text-sm text-fg-muted">Member since {monthLabel(m.joined_at.slice(0, 10))}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-fg-muted">
        Only members see this list; visitors see how many of you there are.{" "}
        <Link href="/me/settings#your-name" className="link">Choose how your name shows</Link>
      </p>
    </section>
  );
}

/** Each finished member's stars and review under a past book. */
function Takes({ takes }: { takes: Take[] }) {
  return (
    <div className="mt-4">
      <h4 className="mb-2 font-semibold">What members thought</h4>
      <ul className="space-y-3">
        {takes.map((t, i) => (
          <li key={i}>
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-semibold">{t.by ?? "A member"}</span>
              {t.stars ? <Stars value={t.stars} size={14} label={`${t.stars} out of 5`} /> : null}
            </p>
            {t.review && <p className="serif mt-0.5 max-w-reading text-subheading leading-snug">&ldquo;{t.review}&rdquo;</p>}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** For visitors to a club taking new members: the next session and one button to join and RSVP. */
function JoinCard({ club }: { club: ChapterWithMeetings }) {
  const next = nextSession(club.meetings, todayISO());
  // The day of a kids' or family club's meeting is for its members: visitors see the month at most.
  const hidden = hidesWhere(club);
  const shown = forEveryone(club).meetings.find((m) => m.id === next?.id) ?? next;
  return (
    <section id="sign-up" className="card mt-8 scroll-mt-20 border-accent p-5" aria-labelledby="join-h">
      <h2 id="join-h" className="text-heading">Taking new members</h2>
      <p className="mt-1">
        {next && shown ? (
          <>
            Next session{hidden ? null : <> <b>{meetingDateLabel(shown)}{rsvpable(next) ? "" : ", date pending"}</b></>}
            {next.book_title ? <> · <em>{next.book_title}</em></> : null}.{hidden ? " Members see the date. " : " "}
            {rsvpable(next) ? "Join the club and RSVP in one step." : "Join the club now and RSVP once the day is set."}
          </>
        ) : (
          <>Anyone with a Read Upstream account can join. It costs nothing.</>
        )}
      </p>
      <Link href={`/c/${club.slug}/join`} className="btn-primary mt-4">
        {rsvpable(next) ? "Join and RSVP" : `Join ${club.name}`}
      </Link>
    </section>
  );
}
