import Link from "next/link";
import type { Metadata } from "next";
import { OPEN_CLUBS } from "@/lib/site";
import { publicClub } from "@/lib/clubs";
import { eventMarathon } from "@/lib/book-marathon";
import { meetingDateLabel } from "@/lib/history";
import { EventRow } from "@/components/EventRow";
import { ShareReview } from "../ShareReview";
import { storeLinksForTitle } from "@/lib/store-links";
import { detailsFor, historyOf, myRsvps } from "@/lib/meetings";
import { dashboardFor } from "@/lib/dashboard";
import { getChapter, organizerViewFor } from "@/lib/db";
import { Stars } from "@/components/Stars";
import { addDays, todayISO } from "@/lib/dates";
import { Cover } from "@/components/Cover";
import { marathonCover, marathonsOrganizedBy, replyCountsFor } from "@/lib/marathon-events";
import { dateLabel, eventTitle } from "@/lib/marathon-event-types";
import { requireAccount } from "../account";
import { MeetingRow } from "../rows";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Events · My Account", robots: { index: false } };

/** My Account › Events: what's coming up (club meetings and read-a-thons), then Past events with your reviews. */
export default async function EventsTab() {
  const { me, clubs } = await requireAccount("/me/events");
  const [marathons, replies] = await Promise.all([marathonsOrganizedBy(me.id), replyCountsFor(me.id)]);
  const today = todayISO();
  const nexts = await Promise.all(
    clubs.map(async (club) => {
      const c = await getChapter(club.slug);
      const m = c?.meetings.find((x) => x.date >= today) ?? null;
      return { club, c, m };
    }),
  );
  // Clubs open to every account (OPEN_CLUBS): their next meeting shows here as an invitation,
  // with only what visitors see (the month), until the person answers yes or maybe and joins.
  const invites = (
    await Promise.all(
      OPEN_CLUBS.filter((slug) => !clubs.some((c) => c.slug === slug)).map(async (slug) => {
        const full = await getChapter(slug).catch(() => null);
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
  const ids = [...nexts, ...invites].flatMap((x) => (x.m ? [x.m.id] : []));
  const [details, answers, history] = await Promise.all([detailsFor(ids), myRsvps(me.id, ids), historyOf(me.id)]);
  const read = nexts
    .flatMap(({ club, c }) => (c?.meetings ?? []).filter((m) => m.date <= today && history[m.id]).map((m) => ({ club, m, h: history[m.id] })))
    .sort((a, b) => b.m.date.localeCompare(a.m.date));
  const cameCount = read.filter((x) => x.h.attended).length;
  const finishedCount = read.filter((x) => x.h.finished).length;
  const upcoming = [...nexts.filter((x) => x.m).map((x) => ({ ...x, invited: false })), ...invites]
    .filter((x) => !(x.invited && answers[x.m!.id] === "no"))
    .sort((a, b) => a.m!.date.localeCompare(b.m!.date));

  const roles = new Map(clubs.map((c) => [c.slug, c.role]));
  // A meeting you organize shows its RSVPs and what it still needs, from that club's dashboard.
  const dashOf = new Map(
    (
      await Promise.all(
        clubs
          .filter((c) => c.role === "organizer")
          .map(async (club) => {
            const view = await organizerViewFor(club.slug);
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
      key: `m-${m!.id}`,
      when: m!.date,
      row: (
        <MeetingRow
          club={club}
          c={c ?? null}
          m={m!}
          d={invited ? undefined : details[m!.id]}
          answer={answers[m!.id]}
          invited={invited}
          organizer={organizer}
          next={dn && dn.number === m!.number ? dn : null}
          dashboard={`/me/dashboard?club=${encodeURIComponent(club.slug)}`}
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
      when: first ?? "9999",
      past,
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
  const pastMarathons = marathonRows.filter((r) => r.past).sort((a, b) => b.when.localeCompare(a.when));

  return (
    <div className="page py-8">
      {/* Planning a read-a-thon sits up top as a ghost button (Jordan, 11 Dec). */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-title">Events</h1>
        <Link href="/read-a-thons" className="btn-secondary btn-sm">Plan a read-a-thon</Link>
      </div>

      <section className="mt-6" aria-labelledby="coming-up">
        <h2 id="coming-up" className="text-heading">Coming up</h2>
        {coming.length > 0 ? (
          <ul className="mt-3 space-y-3">
            {coming.map((x) => (
              <li key={x.key}>{x.row}</li>
            ))}
          </ul>
        ) : (
          <p className="card mt-3 p-5 text-fg-muted">
            Nothing on the calendar yet. When your club sets its next meeting, it shows up here.
          </p>
        )}
      </section>

      {/* Past events, with what you thought of each book, at the bottom (Jordan, 11 Dec). */}
      {(read.length > 0 || pastMarathons.length > 0) && (
        <section className="mt-12" aria-labelledby="past-events">
          <h2 id="past-events" className="text-heading">Past events</h2>
          {read.length > 0 && (
            <>
              <p className="mt-1 text-fg-muted">
                {cameCount} {cameCount === 1 ? "meeting" : "meetings"} attended · {finishedCount} {finishedCount === 1 ? "book" : "books"} finished
              </p>
              <ul className="mt-4 divide-y divide-line">
                {read.map(({ club, m, h }) => (
                  <li key={m.id} className="py-3">
                    <Link href={`/c/${club.slug}/m/${m.number}`} className="flex items-center gap-4 no-underline">
                      <Cover src={m.book_cover_url} title={m.book_title ?? "Untitled"} author={m.book_author} className="w-10 shrink-0" />
                      <span className="min-w-0 flex-1">
                        <span className="serif block text-lg leading-tight text-fg">{m.book_title ?? `No. ${m.number}`}</span>
                        <span className="block text-sm text-fg-muted">
                          {club.name}
                          {meetingDateLabel(m, { weekday: false }) ? ` · ${meetingDateLabel(m, { weekday: false })}` : ""}
                          {h.attended ? " · came" : ""}
                        </span>
                      </span>
                      {h.stars ? <Stars value={h.stars} size={14} /> : h.finished === false ? <span className="text-xs text-fg-muted">Didn&rsquo;t finish</span> : null}
                    </Link>
                    {!h.attended && roles.get(club.slug) === "organizer" && (
                      <p className="mt-1 pl-14 text-sm text-fg-muted">
                        Were you there?{" "}
                        <Link href={`/c/${club.slug}/m/${m.number}#came`} className="link">Mark who came</Link> and it counts as a meeting attended.
                      </p>
                    )}
                    {(h.review || h.stars) && m.book_title && (
                      <div className="mt-2 space-y-1 pl-14">
                        {h.review && <p className="max-w-reading text-fg">&ldquo;{h.review}&rdquo;</p>}
                        <ShareReview links={storeLinksForTitle(m.book_title, m.book_author)} review={h.review} stars={h.stars} />
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}
          {pastMarathons.length > 0 && (
            <>
              <h3 className={`text-subheading ${read.length ? "mt-8" : "mt-3"}`}>Read-a-thons you ran</h3>
              <ul className="mt-3 space-y-3">
                {pastMarathons.map((x) => (
                  <li key={x.key}>{x.row}</li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}
    </div>
  );
}
