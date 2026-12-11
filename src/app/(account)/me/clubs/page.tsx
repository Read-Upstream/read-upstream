import type { Metadata } from "next";
import Link from "next/link";
import { AUDIENCE_LABEL } from "@/lib/clubs";
import type { Audience } from "@/lib/types";
import { AudienceIcon } from "@/components/ClubIcons";
import { EventRow } from "@/components/EventRow";
import { Cover } from "@/components/Cover";
import { getChapter } from "@/lib/db";
import { detailsFor, historyOf, myRsvps, type Answer, type MeetingDetails } from "@/lib/meetings";
import { Stars } from "@/components/Stars";
import { ShareReview } from "@/components/ShareReview";
import { storeLinksForTitle } from "@/lib/store-links";
import { meetingDateLabel } from "@/lib/history";
import { todayISO } from "@/lib/dates";
import { byRole, pickClub, requireAccount } from "../account";
import { ClubSwitch } from "../ClubSwitch";
import { MeetingRow } from "../rows";
import { PageTop } from "../PageTop";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My Book Clubs · My Account", robots: { index: false } };

/**
 * My Account › My Book Clubs: one of your clubs at a time. The title at the left and, at the right, the club toggle
 * with Start a book club under it, as on Organizer (Jordan, 11 Dec). Then the club's row (with
 * Edit club for its organizers; Jordan, 11 Dec), its next meeting, and the books it has read, each with your
 * own stars and review and the links to share it (Jordan, 11 Dec: your reviews live with the club, the meeting
 * and the book, not on Events).
 */
export default async function BookClubTab({ searchParams }: PageProps<"/me/clubs">) {
  const { me, clubs } = await requireAccount("/me/clubs");
  const sorted = byRole(clubs);
  const club = pickClub(sorted, (await searchParams).club);

  const startLink = <Link href="/start" className="btn-secondary btn-sm">Start a book club</Link>;
  if (!club)
    return (
      <div className="page py-8">
        <PageTop title="My Book Clubs" action={startLink} />
        <div className="card mt-6 p-5">
          <p className="serif text-subheading">You&rsquo;re not in a book club yet.</p>
          <p className="mt-1 text-fg-muted">Open an invite link from a friend, or start one yourself.</p>
        </div>
      </div>
    );

  const organizer = club.role === "organizer";
  const c = await getChapter(club.slug).catch(() => null);
  const today = todayISO();
  const next = c?.meetings.find((m) => m.date >= today) ?? null;
  const past = (c?.meetings ?? []).filter((m) => m.date < today).reverse();
  const [[details, answers], history]: [[Record<string, MeetingDetails>, Record<string, Answer>], Awaited<ReturnType<typeof historyOf>>] = await Promise.all([
    next ? Promise.all([detailsFor([next.id]), myRsvps(me.id, [next.id])]) : Promise.resolve([{}, {}] as [Record<string, MeetingDetails>, Record<string, Answer>]),
    historyOf(me.id),
  ]);

  return (
    <div className="page py-8">
      <PageTop
        title="My Book Clubs"
        action={
          <>
            {sorted.length > 1 && <ClubSwitch clubs={sorted} current={club.slug} path="/me/clubs" />}
            {startLink}
          </>
        }
      />

      <div className="mt-8">
        <EventRow
          href={`/c/${club.slug}`}
          art={<AudienceIcon audience={club.audience as Audience} size={44} />}
          title={club.name}
          sub={`${AUDIENCE_LABEL[club.audience as Audience] ?? "Book club"} · ${organizer ? "Organizer" : "Member"}`}
          manage={organizer ? { href: `/c/${club.slug}/organize`, label: "Edit club" } : undefined}
        />
      </div>

      <section className="mt-10" aria-labelledby="club-next">
        <h2 id="club-next" className="text-heading">Next meeting</h2>
        {next ? (
          <div className="mt-3">
            <MeetingRow club={club} c={c} m={next} d={details[next.id]} answer={answers[next.id]} organizer={organizer} />
          </div>
        ) : (
          <p className="card mt-3 p-5 text-fg-muted">
            {organizer ? (
              <>No meeting set yet. <Link href={`/c/${club.slug}/organize`} className="link">Set the next one</Link>.</>
            ) : (
              "No meeting set yet. Your organizer will add the next one."
            )}
          </p>
        )}
      </section>

      {past.length > 0 && (
        <section className="mt-10" aria-labelledby="club-read">
          <h2 id="club-read" className="text-heading">Books the club has read</h2>
          <ul className="mt-3 divide-y divide-line">
            {past.map((m) => {
              const h = history[m.id];
              return (
                <li key={m.id} className="py-3">
                  <Link href={`/c/${club.slug}/m/${m.number}`} className="flex items-center gap-4 no-underline">
                    <Cover src={m.book_cover_url} title={m.book_title ?? "Untitled"} author={m.book_author} className="w-10 shrink-0" />
                    <span className="min-w-0 flex-1">
                      <span className="serif block text-lg leading-tight text-fg">{m.book_title ?? `No. ${m.number}`}</span>
                      <span className="block text-sm text-fg-muted">
                        {[m.book_author, meetingDateLabel(m, { weekday: false }), h?.attended ? "you came" : null].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                    {h?.stars ? (
                      <Stars value={h.stars} size={14} label={`You gave it ${h.stars} out of 5`} />
                    ) : h?.finished === false ? (
                      <span className="text-xs text-fg-muted">Didn&rsquo;t finish</span>
                    ) : null}
                  </Link>
                  {h?.review && m.book_title ? (
                    <div className="mt-2 space-y-1 pl-14">
                      <p className="max-w-reading text-fg">&ldquo;{h.review}&rdquo;</p>
                      <ShareReview links={storeLinksForTitle(m.book_title, m.book_author)} review={h.review} stars={h.stars} />
                    </div>
                  ) : (!h || h.finished === null) && !m.imported && m.book_title ? (
                    <p className="mt-1 pl-14 text-sm">
                      <Link href={`/c/${club.slug}/m/${m.number}#review`} className="link">Add your take</Link>
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
