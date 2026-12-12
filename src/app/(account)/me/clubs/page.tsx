import type { Metadata } from "next";
import Link from "next/link";
import { AUDIENCE_LABEL } from "@/lib/clubs";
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
 * Member the ones you belong to. Each club: its row (Edit club for its organizers), its next meeting and its shelf,
 * a book row of what it has read with your own stars. Your reviews live on My Reviews.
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

  return (
    <div className="page py-8">
      {top}
      {shown.map((club, i) => {
        const c = full[i];
        const next = nexts[i];
        const isOrganizer = club.role === "organizer";
        const past = (c?.meetings ?? []).filter((m) => m.date < today && m.book_title).reverse();
        return (
          <section key={club.slug} id={`club-${club.slug}`} aria-label={club.name} className={`scroll-mt-20 ${i ? "mt-14 pt-10" : "mt-8"}`}>
            <EventRow
              href={`/c/${club.slug}`}
              art={<AudienceIcon audience={club.audience as Audience} size={44} />}
              title={club.name}
              sub={`${AUDIENCE_LABEL[club.audience as Audience] ?? "Book club"} · ${isOrganizer ? "Organizer" : "Member"}`}
              manage={isOrganizer ? { href: `/c/${club.slug}/organize`, label: "Edit club" } : undefined}
            />

            <h3 className="mt-6 text-subheading">Next meeting</h3>
            {next ? (
              <div className="mt-2">
                <MeetingRow club={club} c={c} m={next} d={details[next.id]} answer={answers[next.id]} organizer={isOrganizer} />
              </div>
            ) : (
              <p className="card mt-2 p-5 text-fg-muted">
                {isOrganizer ? (
                  <>No meeting set yet. <Link href={`/c/${club.slug}/organize`} className="link">Set the next one</Link>.</>
                ) : (
                  "No meeting set yet. Your organizer will add the next one."
                )}
              </p>
            )}

            {past.length > 0 && (
              <>
                <div className="mt-6 flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-subheading">The club&rsquo;s shelf</h3>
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
              </>
            )}
          </section>
        );
      })}
    </div>
  );
}
