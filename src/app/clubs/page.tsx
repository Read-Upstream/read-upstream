import Link from "next/link";
import type { Metadata } from "next";
import { shareMeta } from "@/lib/share";
import { getListedChapters, homepageClubs } from "@/lib/db";
import { listedMarathonEvents } from "@/lib/marathon-events";
import { todayISO } from "@/lib/dates";
import { AUDIENCE_LABEL, MEMBERS_SEE_WHERE, cityOf, hidesWhere, isKidsClub, nextSession, publicWhere, rsvpable, takesNewMembers } from "@/lib/clubs";
import { meetingDateLabel, publicDateLabel, monthLabel } from "@/lib/history";
import { AudienceIcon } from "@/components/ClubIcons";
import { Cover } from "@/components/Cover";
import { Stars } from "@/components/Stars";
import { BookCarousel, type CarouselBook } from "@/components/BookCarousel";
import { CardRow } from "@/components/CardRow";
import { ClubsMap } from "@/components/ClubsMap";
import type { ChapterWithMeetings, Meeting } from "@/lib/types";
import { PageTitle } from "@/components/PageTitle";

/** Served from cache, refreshed at most once a minute (Jordan, 10 Dec: clicks were slow on fully dynamic pages). */
export const revalidate = 60;

export const metadata: Metadata = shareMeta({
  path: "/clubs",
  title: "Read Upstream Book Clubs",
  description:
    "Every Read Upstream book club's shelf, ratings and the questions their books raised, so your next pick is never a guess.",
});

type Read = { m: Meeting; club: ChapterWithMeetings; rating: number | null };

const norm = (t: string) =>
  t
    .toLowerCase()
    .replace(/^(the|a|an) /, "")
    .replace(/[:(].*$/, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

function ratingOf(m: Meeting) {
  return m.results.avg_stars ?? m.club_rating ?? null;
}

export default async function ClubsPage() {
  const [clubs, mapClubs, marathons] = await Promise.all([
    getListedChapters().catch(() => []),
    homepageClubs().catch(() => []),
    listedMarathonEvents().catch(() => []),
  ]); // empty rather than a failed build where the database isn't connected (previews); refreshed within a minute
  const today = todayISO();
  const reads: Read[] = clubs.flatMap((club) =>
    club.meetings.filter((m) => m.date < today && m.book_title).map((m) => ({ m, club, rating: ratingOf(m) })),
  );

  const planned = clubs.flatMap((club) => club.meetings.filter((m) => m.date >= today && m.book_title).map((m) => ({ m, club })));

  const recent = reads
    .filter((r) => r.m.date_precision !== "none")
    .sort((a, b) => b.m.date.localeCompare(a.m.date))
    .slice(0, 9);

  // Loved: a book's rating averaged across every club that rated it; 4 stars or more.
  const ratedByBook = new Map<string, Read[]>();
  for (const r of reads) {
    if (r.rating === null) continue;
    const k = norm(r.m.book_title!);
    ratedByBook.set(k, [...(ratedByBook.get(k) ?? []), r]);
  }
  const loved: CarouselBook[] = [...ratedByBook.values()]
    .map((rs) => {
      const latest = [...rs].sort((a, b) => b.m.date.localeCompare(a.m.date))[0];
      const avg = Math.round((rs.reduce((n, r) => n + r.rating!, 0) / rs.length) * 2) / 2;
      const names = [...new Set(rs.map((r) => r.club.name))];
      return { latest, avg, names };
    })
    .filter((x) => x.avg >= 4)
    .sort((a, b) => b.avg - a.avg || b.names.length - a.names.length || b.latest.m.date.localeCompare(a.latest.m.date))
    .slice(0, 24)
    .map(({ latest, avg, names }) => ({
      t: latest.m.book_title!,
      a: latest.m.book_author ?? "",
      src: latest.m.book_cover_url,
      rating: avg,
      note: names.length > 1 ? `${names.length} clubs` : names[0],
      noteTitle: names.length > 1 ? names.join(", ") : undefined,
      href: `/c/${latest.club.slug}#m${latest.m.number}`,
    }));

  const byBook = new Map<string, Read[]>();
  for (const r of reads) {
    const k = norm(r.m.book_title!);
    byBook.set(k, [...(byBook.get(k) ?? []), r]);
  }
  const shared = [...byBook.values()]
    .filter((rs) => new Set(rs.map((r) => r.club.id)).size > 1)
    .sort((a, b) => b.length - a.length)
    .slice(0, 12);

  // Clubs taking new members, listed at the bottom (Jordan, 12 Dec): the ones with a session coming up first.
  const taking = clubs
    .filter(takesNewMembers)
    .map((club) => ({ club, next: nextSession(club.meetings, today) }))
    .sort((a, b) => (a.next?.date ?? "9999").localeCompare(b.next?.date ?? "9999"));

  const withQuestions = reads
    .filter((r) => r.m.notes?.questions.length)
    .sort((a, b) => b.m.date.localeCompare(a.m.date))
    .slice(0, 6);

  return (
    <div className="page py-10 sm:py-14">
      <PageTitle
        title="Read Upstream Book Clubs"
        titleClassName="max-w-reading"
        action={<Link href="/start" className="btn-primary shrink-0">Start a Book Club</Link>}
        lead={<>
          Book clubs led by parents, keeping their families reading. Every club&rsquo;s shelf, ratings and the questions its books
          raised are open to the others, so your next pick is never a guess.
        </>}
      >
        <p className="mt-2 text-fg-muted">
          {clubs.length} {clubs.length === 1 ? "club" : "clubs"} · {reads.length} {reads.length === 1 ? "book" : "books"} read together
          {planned.length > 0 && ` · ${planned.length} planned`}
        </p>
      </PageTitle>

      <section aria-labelledby="clubs">
        <CardRow
          label="The clubs"
          heading={<h2 id="clubs" className="text-headline">The clubs</h2>}
          action={<Link href="/bring" className="btn-secondary btn-sm whitespace-nowrap">Bring your book club</Link>}
        >
          {clubs.map((c) => {
            const past = c.meetings.filter((m) => m.date < today && m.book_title);
            const ahead = c.meetings.filter((m) => m.date >= today && m.book_title);
            // Planned and read books share one row of covers (Jordan, 11 Dec): next up first, then the latest read.
            const shelf = [...ahead, ...past.slice(-4).reverse()].slice(0, 6);
            return (
              <Link key={c.id} href={`/c/${c.slug}`} className="card-link flex h-full flex-col p-5">
                <div className="flex items-center gap-3">
                  <AudienceIcon audience={c.audience} size={36} />
                  <p className="eyebrow">{AUDIENCE_LABEL[c.audience]}{c.ages ? ` · ${c.ages}` : ""}</p>
                </div>
                <p className="serif mt-2 text-heading leading-tight text-fg">{c.name}</p>
                <p className="text-sm text-fg-muted">
                  {[
                    c.virtual ? "Virtual" : c.town ? cityOf(c.town) : null,
                    c.founded ? `since ${monthLabel(c.founded)}` : null,
                    `${past.length} ${past.length === 1 ? "book" : "books"}`,
                    ahead.length ? `${ahead.length} planned` : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                {shelf.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {shelf.map((m) => (
                      <Cover key={m.id} src={m.book_cover_url} title={m.book_title!} author={m.book_author} className="w-12" />
                    ))}
                  </div>
                )}
              </Link>
            );
          })}
        </CardRow>
      </section>

      <section className="mt-14" aria-label="Where the clubs meet">
        <ClubsMap clubs={mapClubs} marathons={marathons} />
      </section>

      {recent.length > 0 && (
        <section className="mt-14" aria-labelledby="recent">
          <h2 id="recent" className="text-headline">Just read</h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recent.map((r) => <ReadCard key={r.m.id} r={r} />)}
          </ul>
        </section>
      )}

      {loved.length > 0 && (
        <section className="mt-14" aria-labelledby="top">
          <h2 id="top" className="text-headline">Clubs loved these</h2>
          <p className="mt-1 text-fg-muted">Rated 4 out of 5 or more, averaged across every club that read it.</p>
          <div className="mt-4">
            <BookCarousel books={loved} label="Books clubs loved" />
          </div>
        </section>
      )}

      {shared.length > 0 && (
        <section className="mt-14" aria-labelledby="shared">
          <h2 id="shared" className="text-headline">Read by more than one club</h2>
          <ul className="mt-4">
            {shared.map((rs) => {
              const first = rs[0].m;
              const rated = rs.map((r) => r.rating).filter((x): x is number => x !== null);
              const avg = rated.length ? Math.round((rated.reduce((a, b) => a + b, 0) / rated.length) * 2) / 2 : null;
              return (
                <li key={first.id} className="flex items-center gap-4 py-3">
                  <Cover src={first.book_cover_url} title={first.book_title!} author={first.book_author} className="w-10" />
                  <div className="min-w-0 flex-1">
                    <p className="serif text-subheading leading-tight">{first.book_title}</p>
                    <p className="text-sm text-fg-muted">{[...new Set(rs.map((r) => r.club.name))].join(", ")}</p>
                  </div>
                  {avg ? <Stars value={avg} size={16} /> : null}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {withQuestions.length > 0 && (
        <section className="mt-14" aria-labelledby="questions">
          <h2 id="questions" className="text-headline">Questions clubs are asking</h2>
          <ul className="mt-4 grid gap-4 md:grid-cols-2">
            {withQuestions.map((r) => (
              <li key={r.m.id} className="card p-5">
                <p className="eyebrow">{r.club.name}</p>
                <p className="serif mt-1 text-subheading leading-tight">{r.m.book_title}</p>
                <ol className="mt-3 list-decimal space-y-1 pl-5">
                  {r.m.notes!.questions.slice(0, 3).map((q, i) => <li key={i}>{q}</li>)}
                </ol>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-16 pt-10" aria-labelledby="join">
        <h2 id="join" className="text-headline">Your club isn&rsquo;t the only one reading upstream</h2>
        <p className="mt-3 max-w-2xl text-base">
          Already in a book club? Bring it here, with its name, schedule and every book you&rsquo;ve read. Starting fresh? Three
          people and a book is enough.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/bring" className="btn-primary">Bring your club</Link>
          <Link href="/start" className="btn-secondary">Start a book club</Link>
        </div>
      </section>

      {taking.length > 0 && (
        <section id="taking-members" className="mt-16 scroll-mt-20" aria-labelledby="taking">
          <h2 id="taking" className="text-headline">Taking new members</h2>
          <p className="mt-1 text-fg-muted">Join with a free Read Upstream account. Once a session has its day set, you RSVP in the same step.</p>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {taking.map(({ club, next }) => (
              <li key={club.id} className="card flex flex-col p-5">
                <div className="flex items-center gap-3">
                  <AudienceIcon audience={club.audience} size={36} />
                  <p className="serif text-heading leading-tight">
                    <Link href={`/c/${club.slug}`} className="text-fg no-underline hover:underline">{club.name}</Link>
                  </p>
                </div>
                <p className="mt-2 text-sm text-fg-muted">
                  {[AUDIENCE_LABEL[club.audience], club.ages, publicWhere(club)].filter(Boolean).join(" · ")}
                </p>
                {next ? (
                  <div className="mt-4 flex gap-3">
                    <Cover src={next.book_cover_url} title={next.book_title ?? "Book to be chosen"} author={next.book_author} className="w-12 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">Next session · {meetingDateLabel(next)}{rsvpable(next) || isKidsClub(club.audience) ? "" : ", date pending"}</p>
                      <p className="serif text-subheading leading-tight">{next.book_title ?? "Book to be chosen"}</p>
                      {next.book_author && <p className="text-sm text-fg-muted">{next.book_author}</p>}
                    </div>
                  </div>
                ) : (
                  <p className="mt-4 text-sm">{hidesWhere(club) ? `${MEMBERS_SEE_WHERE}.` : "Next session to be set."}</p>
                )}
                <div className="mt-auto pt-5">
                  <Link href={`/c/${club.slug}/join`} className="btn-primary btn-sm">
                    {rsvpable(next) ? "Join and RSVP" : "Join"}
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function ReadCard({ r }: { r: Read }) {
  const label = publicDateLabel(r.m);
  return (
    <li>
      <Link href={`/c/${r.club.slug}#m${r.m.number}`} className="card-link flex h-full gap-4 p-4">
        <Cover src={r.m.book_cover_url} title={r.m.book_title!} author={r.m.book_author} className="w-16" />
        <div className="min-w-0">
          <p className="text-sm text-fg-muted">{r.club.name}{label ? ` · ${label}` : ""}</p>
          <p className="serif text-subheading leading-tight text-fg">{r.m.book_title}</p>
          {r.m.book_author && <p className="text-sm text-fg-muted">{r.m.book_author}</p>}
          {r.rating ? <div className="mt-1"><Stars value={r.rating} size={14} /></div> : null}
          {r.m.notes?.questions[0] ? <p className="mt-2 text-sm">&ldquo;{r.m.notes.questions[0]}&rdquo;</p> : null}
        </div>
      </Link>
    </li>
  );
}
