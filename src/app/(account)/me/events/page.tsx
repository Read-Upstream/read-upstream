import Link from "next/link";
import type { Metadata } from "next";
import { OPEN_CLUBS } from "@/lib/site";
import { publicClub } from "@/lib/clubs";
import { eventMarathon } from "@/lib/book-marathon";
import { EventRow } from "@/components/EventRow";
import { detailsFor, historyOf, myRsvps } from "@/lib/meetings";
import { dashboardFor } from "@/lib/dashboard";
import { chaptersFor, organizerViewsFor, type OrganizerView } from "@/lib/db";
import { addDays, todayISO } from "@/lib/dates";
import { Cover } from "@/components/Cover";
import { marathonCover, marathonsOrganizedBy, replyCountsFor } from "@/lib/marathon-events";
import { dateLabel, eventTitle } from "@/lib/marathon-event-types";
import { requireAccount } from "../account";
import { MeetingRow } from "../rows";
import { PastList, UpcomingList, type PastItem } from "../EventLists";
import { PageTitle } from "@/components/PageTitle";
import type { Answer } from "@/lib/meetings";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My Events · My Account", robots: { index: false } };

/**
 * My Account › My Events: Coming up (club meetings and read-a-thons, soonest first, six at a time), then every
 * Past event, latest first, with search and filters. Past events use the same row as upcoming ones; your
 * reviews live on the My Book Clubs tab, the meeting page and the book's page (Jordan, 11 Dec).
 */
export default async function EventsTab() {
  const { me, clubs } = await requireAccount("/me/events");
  const [marathons, replies] = await Promise.all([marathonsOrganizedBy(me.id), replyCountsFor(me.id)]);
  const today = todayISO();
  // Your clubs and the open ones in one load, not a string of queries per club; the clubs you run, alongside.
  const viewsP = organizerViewsFor(clubs.filter((c) => c.role === "organizer").map((c) => c.slug)).catch(() => new Map<string, OrganizerView>());
  const loaded = await chaptersFor([...clubs.map((c) => c.slug), ...OPEN_CLUBS]);
  const nexts = await Promise.all(
    clubs.map(async (club) => {
      const c = loaded.get(club.slug) ?? null;
      const ms = (c?.meetings ?? []).filter((x) => x.date >= today);
      return { club, c, ms };
    }),
  );
  // Clubs open to every account (OPEN_CLUBS): their next meeting shows here as an invitation,
  // with only what visitors see (the month), until the person answers yes or maybe and joins.
  const invites = (
    await Promise.all(
      OPEN_CLUBS.filter((slug) => !clubs.some((c) => c.slug === slug)).map(async (slug) => {
        const full = loaded.get(slug) ?? null;
        if (!full) return null;
        const c = publicClub(full);
        const m = c.meetings.find((x) => x.date >= today) ?? null;
        return m ? { club: { slug, name: c.name }, c, m, invited: true } : null;
      }),
    )
  ).filter((x) => x !== null);
  const covers = await Promise.all(
    marathons.map((m) => {
      const book = eventMarathon(m);
      return book ? marathonCover(book).catch(() => null) : Promise.resolve(null);
    }),
  );
  // Every past meeting of your clubs (not books pasted in from a club's old list), latest first.
  const pastMeetings = nexts
    .flatMap(({ club, c }) => (c?.meetings ?? []).filter((m) => m.date < today && !m.imported).map((m) => ({ club, c, m })))
    .sort((a, b) => b.m.date.localeCompare(a.m.date));
  const comingMeetings = nexts.flatMap(({ club, c, ms }) => ms.map((m) => ({ club, c, m, invited: false })));
  const ids = [...comingMeetings, ...invites].map((x) => x.m.id);
  const pastIds = pastMeetings.map((x) => x.m.id);
  const [details, answers, pastAnswers, history] = await Promise.all([
    detailsFor(ids),
    myRsvps(me.id, ids),
    myRsvps(me.id, pastIds),
    historyOf(me.id),
  ]);
  const cameCount = pastMeetings.filter((x) => history[x.m.id]?.attended).length;
  const finishedCount = pastMeetings.filter((x) => history[x.m.id]?.finished).length;
  const upcoming = [...comingMeetings, ...invites]
    .filter((x) => !(x.invited && answers[x.m.id] === "no"))
    .sort((a, b) => a.m.date.localeCompare(b.m.date));

  const roles = new Map(clubs.map((c) => [c.slug, c.role]));
  const views = await viewsP;
  // A meeting you organize shows its RSVPs and what it still needs, from that club's dashboard.
  const dashOf = new Map(
    (
      await Promise.all(
        clubs
          .filter((c) => c.role === "organizer")
          .map(async (club) => {
            const view = views.get(club.slug);
            return view ? ([club.slug, (await dashboardFor(view)).next] as const) : null;
          }),
      )
    ).filter((x) => x !== null),
  );

  // Club meetings and read-a-thons share one "Coming up" list, soonest first, in one row format.
  const meetingRows = upcoming.map(({ club, c, m, invited }) => {
    const organizer = roles.get(club.slug) === "organizer";
    const dn = organizer ? dashOf.get(club.slug) : null;
    return {
      key: `m-${m.id}`,
      when: m.date,
      row: (
        <MeetingRow
          club={club}
          c={c ?? null}
          m={m}
          d={invited ? undefined : details[m.id]}
          answer={answers[m.id]}
          invited={invited}
          organizer={organizer}
          next={dn && dn.number === m.number ? dn : null}
          dashboard={`/organizer#org-${club.slug}`}
        />
      ),
    };
  });
  const marathonRows = marathons.map((m, i) => {
    const first = m.finalDate ?? [...m.dates].sort()[0] ?? null;
    const last = m.finalDate ? addDays(m.finalDate, m.days - 1) : [...m.dates].sort().at(-1) ?? null;
    const past = Boolean(last && last < today);
    return {
      key: `r-${m.slug}`,
      when: (past ? last : first) ?? "9999",
      past,
      text: [m.title, eventMarathon(m)?.tradition, m.group, m.town].filter(Boolean).join(" "),
      club: m.group ?? "",
      row: (
        <EventRow
          href={`/read-a-thons/e/${m.slug}`}
          art={<Cover src={covers[i]} title={m.title} author={eventMarathon(m)?.tradition ?? null} className="w-14" />}
          eyebrow={`Read-a-thon · ${
            m.finalDate
              ? dateLabel(m.finalDate, m.days, m.monthOnly)
              : m.dates.length
                ? `Choosing between ${m.dates.length} ${m.dates.length === 1 ? "date" : "dates"}`
                : "No date yet"
          }`}
          title={eventTitle(m.title)}
          sub={[m.group, m.town].filter(Boolean).join(" · ")}
          status={past ? "You organized it" : "You're organizing"}
          manage={{ href: `/read-a-thons/e/${m.slug}/organize` }}
          more={
            past ? undefined : (
              <p className="text-sm text-fg-muted">
                {replies[m.slug]?.families
                  ? `${replies[m.slug].families} ${replies[m.slug].families === 1 ? "family has" : "families have"} replied · ${replies[m.slug].readers} ${replies[m.slug].readers === 1 ? "reader" : "readers"}`
                  : "No replies yet"}
              </p>
            )
          }
        />
      ),
    };
  });
  const coming = [...meetingRows, ...marathonRows.filter((r) => !r.past)].sort((a, b) => a.when.localeCompare(b.when));

  // Past events: club meetings and read-a-thons you ran, latest first, in the same row as Coming up.
  const pastMeetingItems: (PastItem & { when: string })[] = pastMeetings.map(({ club, c, m }) => {
    const h = history[m.id];
    const organizer = roles.get(club.slug) === "organizer";
    return {
      key: `m-${m.id}`,
      when: m.date,
      text: [m.book_title, m.book_author, club.name, c?.place, c?.town].filter(Boolean).join(" "),
      club: club.name,
      kind: "meeting",
      year: m.date.slice(0, 4),
      row: (
        <MeetingRow
          club={club}
          c={c ?? null}
          m={m}
          status={pastStatus(h?.attended ?? false, pastAnswers[m.id])}
          more={
            !h?.attended && organizer ? (
              <p className="relative z-10 text-sm text-fg-muted">
                Were you there? <Link href={`/c/${club.slug}/m/${m.number}#came`} className="link">Mark who came</Link>
              </p>
            ) : undefined
          }
        />
      ),
    };
  });
  const past: PastItem[] = [
    ...pastMeetingItems,
    ...marathonRows
      .filter((r) => r.past)
      .map((r) => ({ key: r.key, when: r.when, row: r.row, text: r.text, club: r.club, kind: "readathon" as const, year: r.when.slice(0, 4) })),
  ]
    .sort((a, b) => b.when.localeCompare(a.when))
    .map(({ key, row, text, club, kind, year }) => ({ key, row, text, club, kind, year }));

  return (
    <div className="page py-8">
      {/* Planning a read-a-thon sits up top as a ghost button (Jordan, 11 Dec): the pattern every My Account page follows (PageTitle). */}
      <PageTitle title="My Events" action={<Link href="/read-a-thons" className="btn-secondary btn-sm">Plan a read-a-thon</Link>} />

      <section className="mt-8" aria-labelledby="coming-up">
        <h2 id="coming-up" className="text-heading">Coming up</h2>
        {coming.length > 0 ? (
          <UpcomingList items={coming.map(({ key, row }) => ({ key, row }))} />
        ) : (
          <p className="card mt-3 p-5 text-fg-muted">
            Nothing on the calendar yet. When your club sets its next meeting, it shows up here.
          </p>
        )}
      </section>

      {past.length > 0 && (
        <section className="mt-12" aria-labelledby="past-events">
          <h2 id="past-events" className="text-heading">Past events</h2>
          {pastMeetings.length > 0 && (
            <p className="mt-1 text-fg-muted">
              {cameCount} {cameCount === 1 ? "meeting" : "meetings"} attended · {finishedCount} {finishedCount === 1 ? "book" : "books"} finished ·{" "}
              <Link href="/me/clubs" className="link">Your reviews</Link>
            </p>
          )}
          <PastList items={past} />
        </section>
      )}
    </div>
  );
}

/** A past meeting's status line: whether you came, or failing that what you said you'd do. */
function pastStatus(attended: boolean, answer: Answer | undefined) {
  if (attended) return "You came";
  if (answer === "yes") return "You said you'd come";
  if (answer === "maybe") return "You said maybe";
  if (answer === "no") return "You couldn't make it";
  return "You didn't reply";
}
