import type { Metadata } from "next";
import Link from "next/link";
import { AUDIENCE_LABEL, nothingPlanned } from "@/lib/clubs";
import type { Audience } from "@/lib/types";
import { AudienceIcon } from "@/components/ClubIcons";
import { EventRow } from "@/components/EventRow";
import { BookCarousel } from "@/components/BookCarousel";
import { chaptersFor } from "@/lib/db";
import { detailsFor, historyOf, myRsvps } from "@/lib/meetings";
import { meetingDateLabel } from "@/lib/history";
import { todayISO } from "@/lib/dates";
import { byRole, requireAccount } from "../account";
import { MeetingRow } from "../rows";
import { PageTitle } from "@/components/PageTitle";
import { RoleSwitch } from "./RoleSwitch";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My Book Clubs · My Account", robots: { index: false } };

/**
 * My Account › My Book Clubs: every club you're in, one after another (Jordan, 11 Dec). Someone who organizes one club
 * and is a member of another gets an Organizer / Member toggle at the top right (only them: Jordan, 12 Dec), with Start a book club under it: Organizer lists the clubs you run,
 * Member the ones you belong to. The club rows first (Edit club for its organizers), then the next meeting of each,
 * soonest first, then each club's shelf, a book row of what it has read with your own stars (Jordan, 16 Dec). Your reviews live on My Reviews.
 */
export default async function MyBookClubsTab({ searchParams }: PageProps<"/me/clubs">) {
  const { me, clubs, organizer } = await requireAccount("/me/clubs");
  const sp = await searchParams;
  // ?club= (from a club's breadcrumbs) opens the side that club is on.
  const asked = clubs.find((c) => c.slug === sp.club);
  const wantMember = asked ? asked.role !== "organizer" : sp.view === "member";
  // The Organizer / Member switch only for someone who is both (Jordan, 12 Dec): everyone else sees all their clubs.
  const both = organizer && clubs.some((c) => c.role !== "organizer");
  const view = both ? (wantMember ? "member" : "organizer") : "all";
  const shown = byRole(clubs).filter((c) => (view === "all" ? true : view === "organizer" ? c.role === "organizer" : c.role !== "organizer"));

  const startLink = <Link href="/start" className="btn-secondary btn-sm">Start a book club</Link>;
  const top = (
    <PageTitle
      title="My Book Clubs"
      action={
        <>
          {both && <RoleSwitch current={view === "member" ? "member" : "organizer"} />}
          {startLink}
        </>
      }
    />
  );

  if (!shown.length)
    return (
      <div className="page py-8">
        {top}
        <div className="card mt-6 p-5">
          {view === "member" ? (
            <p className="text-fg-muted">You organize every club you&rsquo;re in. Clubs you join as a member show here.</p>
          ) : (
            <>
              <p className="serif text-subheading">You&rsquo;re not in a book club yet.</p>
              <p className="mt-1 text-fg-muted">Open an invite link from a friend, or start one yourself.</p>
            </>
          )}
        </div>
      </div>
    );

  const today = todayISO();
  // Every club in one load (three database rounds however many clubs), not a string of queries per club.
  const loaded = await chaptersFor(shown.map((c) => c.slug)).catch(() => null);
  const full = shown.map((club) => loaded?.get(club.slug) ?? null);
  const nexts = full.map((c) => c?.meetings.find((m) => m.date >= today) ?? null);
  const ids = nexts.filter((m) => m !== null).map((m) => m.id);
  const [details, answers, history] = await Promise.all([detailsFor(ids), myRsvps(me.id, ids), historyOf(me.id)]);
  // Next meetings across every club, soonest first (Jordan, 16 Dec). A date still to be decided sorts last.
  const upcoming = shown
    .map((club, i) => ({ club, c: full[i], m: nexts[i] }))
    .filter((x): x is typeof x & { m: NonNullable<typeof x.m> } => x.m !== null)
    .sort((a, b) => a.m.date.localeCompare(b.m.date) || a.club.name.localeCompare(b.club.name));
  // Clubs with nothing on the calendar: a quiet line each, under the meetings.
  const without = shown.map((club, i) => ({ club, c: full[i] })).filter((_, i) => !nexts[i]);

  return (
    <div className="page py-8">
      {top}

      {/* The clubs first, then their next meetings, then what each has read (Jordan, 16 Dec). */}
      <section aria-labelledby="your-clubs" className="mt-8">
        <h2 id="your-clubs" className="sr-only">Your book clubs</h2>
        <ul className="space-y-3">
          {shown.map((club) => {
            const isOrganizer = club.role === "organizer";
            return (
              <li key={club.slug} id={`club-${club.slug}`} className="scroll-mt-20">
                <EventRow
                  href={`/c/${club.slug}`}
                  art={<AudienceIcon audience={club.audience as Audience} size={44} />}
                  title={club.name}
                  sub={`${AUDIENCE_LABEL[club.audience as Audience] ?? "Book club"} · ${isOrganizer ? "Organizer" : "Member"}`}
                  manage={isOrganizer ? { href: `/c/${club.slug}/organize`, label: "Edit club" } : undefined}
                />
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="next-meetings" className="mt-12">
        <h2 id="next-meetings" className="text-heading">{upcoming.length > 1 ? "Next meetings" : "Next meeting"}</h2>
        {upcoming.length > 0 && (
          <ul className="mt-4 space-y-3">
            {upcoming.map(({ club, c, m }) => (
              <li key={m.id}>
                <MeetingRow club={club} c={c} m={m} d={details[m.id]} answer={answers[m.id]} organizer={club.role === "organizer"} />
              </li>
            ))}
          </ul>
        )}
        {without.length > 0 && (
          <ul className={`${upcoming.length ? "mt-4" : "mt-4 card p-5"} space-y-2`}>
            {without.map(({ club, c }) => (
              <li key={club.slug} className="text-fg-muted">
                <span className="font-semibold text-fg">{club.name}</span>
                {c && nothingPlanned(c, today) ? (
                  <>: no meeting planned right now.</>
                ) : club.role === "organizer" ? (
                  <>
                    : no meeting set yet. <Link href={`/c/${club.slug}/organize#meetings`} className="link">Set the next one</Link> or mark none planned.
                  </>
                ) : (
                  <>: no meeting set yet. Your organizer will add the next one.</>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {shown.map((club, i) => {
        const past = (full[i]?.meetings ?? []).filter((m) => m.date < today && m.book_title).reverse();
        if (!past.length) return null;
        return (
          <section key={club.slug} aria-label={`What ${club.name} has read`} className="mt-12">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-heading">{shown.length > 1 ? `What ${club.name} has read` : "The club\u2019s shelf"}</h2>
              <Link href="/me/reviews" className="link text-sm">Your reviews</Link>
            </div>
            <div className="mt-2">
              <BookCarousel
                label={`Books ${club.name} has read`}
                center={0}
                books={past.map((m) => ({
                  t: m.book_title ?? "Untitled",
                  a: m.book_author ?? "",
                  src: m.book_cover_url,
                  href: `/c/${club.slug}/m/${m.number}`,
                  rating: history[m.id]?.stars ?? null,
                  note: m.imported ? meetingDateLabel(m, { weekday: false }) : `No. ${m.number} · ${meetingDateLabel(m, { weekday: false })}`,
                }))}
              />
            </div>
          </section>
        );
      })}
    </div>
  );
}
