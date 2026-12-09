import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { chapterPrivate, getChapter } from "@/lib/db";
import { currentPerson, membersOf, openProposals, roleIn } from "@/lib/members";
import { isKidsClub } from "@/lib/clubs";
import { MemberArea } from "./MemberArea";
import { todayISO } from "@/lib/dates";
import { MeetingHeader, MeetingRecord } from "@/components/MeetingCard";
import { RecordOpener } from "./RecordOpener";
import { Cover } from "@/components/Cover";
import { Stars } from "@/components/Stars";
import { CopyShare } from "@/components/CopyShare";
import { AudienceIcon, CalendarIcon, PinIcon, ShelfIcon } from "@/components/ClubIcons";
import { AUDIENCE_LABEL, cityOf } from "@/lib/clubs";
import { SITE } from "@/lib/site";
import { detailsFor, headCount, myRsvps, rsvpsFor } from "@/lib/meetings";
import Link from "next/link";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/c/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const c = await getChapter(slug).catch(() => null);
  return c ? { title: c.name, description: `${c.name}: ${c.schedule ?? ""} at ${c.place ?? ""}.` } : {};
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
          return { proposals, count: members.length, inviteCode: canInvite ? priv?.inviteCode ?? null : null };
        })()
      : null;

  const today = todayISO();
  const upcoming = c.meetings.filter((m) => m.date >= today);
  const next = upcoming[0];
  const later = upcoming.slice(1);
  const past = c.meetings.filter((m) => m.date < today).reverse();
  const tonight = next && next.date === today ? next : null;
  // Only offer the record once a meeting has happened (or is tonight).
  const recordable = tonight ?? past[0] ?? null;
  const nextDetails = next ? (await detailsFor([next.id]))[next.id] : null;
  const nextRsvp =
    next && me && member
      ? await Promise.all([myRsvps(me.id, [next.id]), rsvpsFor(next.id)]).then(([mine, all]) => ({ mine: mine[next.id] ?? null, count: headCount(all) }))
      : null;
  const city = c.town ? cityOf(c.town) : null;
  const where = [c.place, city && c.place?.includes(city) ? null : c.town].filter(Boolean).join(", ");

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="flex items-center gap-3">
        <AudienceIcon audience={c.audience} size={44} />
        <p className="eyebrow">
          Book club · {AUDIENCE_LABEL[c.audience]}
          {c.ages ? ` · ${c.ages}` : ""}
        </p>
      </div>
      <h1 className="mt-2 text-4xl leading-tight sm:text-5xl">{c.name}</h1>
      {c.about && <p className="serif mt-2 text-xl leading-snug">{c.about}</p>}
      <ul className="mt-4 space-y-1.5">
        {where && (
          <li className="flex items-center gap-2 text-lg">
            <PinIcon size={22} />
            <span>{where}</span>
          </li>
        )}
        {c.schedule && (
          <li className="flex items-center gap-2">
            <CalendarIcon size={22} />
            <span>{c.schedule}</span>
          </li>
        )}
      </ul>

      {next && (
        <section className="card mt-8 p-5" aria-labelledby="next">
          <h2 id="next" className="mb-4 text-sm font-semibold">
            {tonight ? "Today" : "Next meeting"}
          </h2>
          <MeetingHeader m={next} time={nextDetails?.start_time ?? c.meeting_time} big />
          {nextDetails?.place && nextDetails.place !== c.place && (
            <p className="mt-3 flex items-center gap-2">
              <PinIcon size={20} />
              <span>{nextDetails.place}</span>
            </p>
          )}
          {nextRsvp && (
            <p className="mt-3 text-sm">
              {nextRsvp.mine === "yes" ? "You're coming." : nextRsvp.mine === "maybe" ? "You said maybe." : nextRsvp.mine === "no" ? "You can't make it." : "You haven't answered yet."}
              {nextRsvp.count.yes > 0 && <span className="text-muted"> · {nextRsvp.count.yes} coming</span>}
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href={`/c/${c.slug}/m/${next.number}`} className={member ? "btn-primary" : "btn-secondary"}>
              {member ? "RSVP and questions" : "Meeting details"}
            </Link>
            <a href={`/c/${c.slug}/m/${next.number}/calendar`} className="btn-secondary gap-2">
              <CalendarIcon size={20} />
              Add to calendar
            </a>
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
            <div className="mt-5 border-t border-rule pt-4">
              <MeetingRecord m={tonight} />
            </div>
          ) : null}
          {later.length > 0 && (
            <p className="mt-4 border-t border-rule pt-3 text-sm text-muted">
              Then:{" "}
              {later
                .map((m) => `No. ${m.number}, ${m.book_title ?? "book to be chosen"}`)
                .join(" · ")}
            </p>
          )}
        </section>
      )}

      {recordable && <RecordOpener slug={c.slug} number={recordable.number} label={tonight ? "Fill in today’s record" : `Fill in the record for No. ${recordable.number}`} />}

      {!next && c.meetings.length === 0 && (
        <section className="card mt-8 p-5">
          <p className="serif text-xl">The first meeting is being planned.</p>
          <p className="mt-1 text-muted">Check back soon for the date and the first book.</p>
        </section>
      )}

      {past.length > 0 && (
        <section className="mt-10" aria-labelledby="shelf">
          <div className="flex items-center gap-2">
            <ShelfIcon size={26} />
            <h2 id="shelf" className="text-2xl">Our shelf</h2>
            <span className="text-muted">· {past.length} {past.length === 1 ? "book" : "books"}</span>
          </div>
          <ol className="mt-4 flex gap-4 overflow-x-auto border-b-4 border-ink/80 pb-3">
            {[...past].reverse().map((m) => (
              <li key={m.id} className="w-24 shrink-0">
                <a href={`#m${m.number}`} className="block no-underline">
                  <Cover src={m.book_cover_url} title={m.book_title ?? "Untitled"} author={m.book_author} className="w-full text-[8px]" />
                  <p className="mt-1 line-clamp-2 text-sm leading-tight font-semibold text-ink">{m.book_title}</p>
                  {m.results.avg_stars ? (
                    <Stars value={m.results.avg_stars} label={`${m.results.avg_stars} out of 5 stars`} />
                  ) : (
                    <p className="text-xs text-muted">No. {m.number}</p>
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
        />
      )}

      <div className="mt-10 grid gap-8 sm:grid-cols-2">
        {c.criteria.length > 0 && <section aria-labelledby="criteria">
          <h2 id="criteria" className="text-2xl">How we choose books</h2>
          <ul className="mt-3 space-y-2">
            {c.criteria.map((x) => (
              <li key={x} className="flex gap-2">
                <span aria-hidden="true" className="mt-2.5 h-0.5 w-3 shrink-0 bg-salmon" />
                <span>{x}</span>
              </li>
            ))}
          </ul>
        </section>}
        {c.format.length > 0 && <section aria-labelledby="format">
          <h2 id="format" className="text-2xl">How a meeting runs</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5">
            {c.format.map((x) => <li key={x}>{x}</li>)}
          </ol>
        </section>}
      </div>

      <section className="mt-12" aria-labelledby="past">
        <h2 id="past" className="text-2xl">What we&rsquo;ve read</h2>
        {past.length === 0 && <p className="mt-3 text-muted">Our first meeting is coming up.</p>}
        <ol className="mt-4 space-y-4">
          {past.map((m) => (
            <li key={m.id} id={`m${m.number}`} className="card scroll-mt-4 p-5">
              <Link href={`/c/${c.slug}/m/${m.number}`} className="block no-underline text-ink hover:opacity-80">
                <MeetingHeader m={m} />
              </Link>
              <div className="mt-4 border-t border-rule pt-4">
                <MeetingRecord m={m} />
              </div>
            </li>
          ))}
        </ol>
      </section>
      {!member && (
        <p className="mt-12 border-t border-rule pt-4 text-sm text-muted">
          {me ? (
            <>Want to join? Ask a member for an invite link.</>
          ) : (
            <>
              Member? <a href={`/signin?next=/c/${c.slug}`} className="font-semibold text-ink underline">Sign in</a>
            </>
          )}{" "}
          · Running this club? <a href={`/c/${c.slug}/organize`} className="font-semibold text-ink underline">Organizer tools</a>
        </p>
      )}
    </div>
  );
}
