import Link from "next/link";
import type { Metadata } from "next";
import { shareMeta } from "@/lib/share";
import { MARATHONS, fmtHours, readingHours, type Marathon } from "@/lib/marathons";
import { PLAYBOOK_LINE } from "@/data/marathon-content";
import { SITE } from "@/lib/site";
import { listedMarathonEvents, marathonCover, pendingLabel } from "@/lib/marathon-events";
import { dateLabel } from "@/lib/marathon-event-types";
import { bookByTitle } from "@/lib/books";
import { coverShape, foundCover } from "@/lib/covers";
import { BookGrid, BookTile } from "@/components/BookTile";
import { Cover } from "@/components/Cover";
import { EventRow } from "@/components/EventRow";
import { FishBullet } from "@/components/ClubIcons";
import { IconFriends, IconInvite, IconOpenBook, IconPhone } from "@/components/Icons";
import { daysUntil } from "@/lib/seasons";
import { bookMarathon } from "@/lib/book-marathon";
import { PageTitle } from "@/components/PageTitle";

export const revalidate = 600;

export const metadata: Metadata = shareMeta({
  path: "/read-a-thons",
  title: "Read-a-thons",
  description:
    "Read a whole book aloud together in a day or a weekend. Free plans with done-by times, a pacing calculator and invites.",
});

const SHELVES: Marathon["shelf"][] = ["Seasonal", "Scripture", "Classics", "Kids today"];

const coverOf = (m: Marathon) => marathonCover(m);

/** Shape of the cover coverOf() picks, when measured. */
function shapeOfCover(m: Marathon) {
  const b = bookByTitle(m.title);
  return coverShape(`m:${m.id}`) ?? (b ? coverShape(b.id) : undefined);
}

function shelfOf(shelf: Marathon["shelf"], now: Date) {
  // Seasonal gathers every book tied to a season or holiday, including scripture (the Gospels at Easter).
  const ms = MARATHONS.filter((m) => (shelf === "Seasonal" ? Boolean(m.season) : m.shelf === shelf));
  return shelf === "Seasonal" ? ms.sort((a, b) => daysUntil(a.season, now) - daysUntil(b.season, now)) : ms;
}

// Four plain steps with the site's engraved icons, no demo phones (Jordan, 11 Dec).
const STEPS = [
  { Icon: IconOpenBook, title: "Pick a book, get the plan", body: "Search for any book or choose a popular one. The reading is split into chunks, each with a done-by time." },
  { Icon: IconInvite, title: "Make the invite", body: "Pick the format and times, offer a few dates, and add the place, food and chaperones. No account needed." },
  { Icon: IconPhone, title: "Share one link", body: "Families open the invite, see the reading schedule, and say which dates work and how they can help." },
  { Icon: IconFriends, title: "Get the headcount, set the date", body: "See every reply in one place, pick the date that works best, and the invite updates itself." },
];

const OTHER = [
  "Overnight and chaperone details on the invite",
  "A message to paste and a QR code to share",
  "Setup notes for the harder chunks",
  "List it on the map or keep it private",
  "A private organizer link to manage replies",
  "A video playbook for running one",
];

export default async function MarathonsPage() {
  const upcoming = await listedMarathonEvents();
  // A searched book's cover, found by title and author (cached a month).
  const ownCovers = await Promise.all(upcoming.map((e) => (e.book ? marathonCover(bookMarathon(e.book)).catch(() => null) : null)));
  const covers = new Map(await Promise.all(MARATHONS.map(async (m) => [m.id, await coverOf(m)] as const)));
  const now = new Date();
  return (
    <div className="page py-10">
      <PageTitle
        title="Read a whole book aloud, together"
        titleClassName="max-w-reading"
        lead={<>
          One book, cover to cover, in a day or a weekend. One voice at a time, and everyone reads. The{" "}
          <Link href="/lists" className="link">book lists</Link> help you choose; a read-a-thon is how you read one together.
        </>}
      />
      <div className="flex flex-wrap gap-3">
        <Link href="/read-a-thons/invite" className="btn-primary">Plan one and invite people</Link>
        <a href="#playbook" className="btn-secondary">How to run one</a>
      </div>

      {upcoming.length > 0 && (
        <section className="mt-10" aria-labelledby="upcoming-h">
          <h2 id="upcoming-h" className="text-headline">Coming up</h2>
          <ul className="mt-4 space-y-3">
            {upcoming.map((e, i) => {
              const m = MARATHONS.find((x) => x.id === e.marathonId);
              const author = m ? (m.shelf !== "Scripture" ? m.tradition : null) : (e.book?.author ?? null);
              return (
                <li key={e.slug ?? `private-${i}`}>
                  <EventRow
                    href={e.slug ? `/read-a-thons/e/${e.slug}` : undefined}
                    art={<Cover src={e.book ? ownCovers[i] : covers.get(e.marathonId)} title={e.title} author={author} className="w-14" />}
                    eyebrow={`Read-a-thon · ${e.datePending ? pendingLabel(e.dateOptions, e.days) : dateLabel(e.startDate, e.days, e.monthOnly)}`}
                    title={e.title}
                    sub={[e.group, e.town].filter(Boolean).join(" · ")}
                  />
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section id="how" className="mt-14 scroll-mt-6" aria-labelledby="how-h">
        <h2 id="how-h" className="text-headline">How it works</h2>
        <ol className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((x, i) => (
            <li key={x.title} className="card flex flex-col p-5">
              <div className="flex items-center justify-between">
                <x.Icon className="size-16" />
                <span className="serif text-headline leading-none text-accent-text" aria-hidden="true">{i + 1}</span>
              </div>
              <p className="serif mt-3 text-subheading leading-tight">{x.title}</p>
              <p className="mt-1.5 text-[0.95rem]">{x.body}</p>
            </li>
          ))}
        </ol>
        <div className="mt-12 max-w-reading border-t border-line pt-5">
          <p className="label">Also included</p>
          <ul className="mt-2 grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
            {OTHER.map((x) => (
              <li key={x} className="flex gap-2 text-sm">
                <FishBullet size={16} className="h-lh shrink-0" />
                <span>{x}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {SHELVES.map((shelf) => (
        <section key={shelf} className="mt-10" aria-labelledby={`shelf-${shelf}`}>
          <h2 id={`shelf-${shelf}`} className="text-headline">{shelf}</h2>
          <BookGrid className="mt-4">
            {shelfOf(shelf, now).map((m) => (
              <BookTile
                key={m.id}
                href={`/read-a-thons/${m.id}`}
                eyebrow={m.season}
                title={m.title}
                lines={[`${m.estimated ? "About " : ""}${fmtHours(readingHours(m.words))} hours · ${m.presets[0].name}`]}
                action={<Link href={`/read-a-thons/invite?book=${m.id}`} className="btn-secondary btn-sm">Organize it</Link>}
                cover={
                  <Cover
                    src={covers.get(m.id)}
                    credit={foundCover(`m:${m.id}`)?.cr}
                    shape={shapeOfCover(m)}
                    title={m.title}
                    author={m.shelf === "Scripture" ? null : m.tradition}
                    className="w-full"
                  />
                }
              />
            ))}
          </BookGrid>
        </section>
      ))}

      <section id="playbook" className="mt-14 scroll-mt-6" aria-labelledby="playbook-h">
        <h2 id="playbook-h" className="text-headline">How to run one</h2>
        <video
          className="mt-4 aspect-video w-full max-w-reading rounded-lg border border-line bg-page"
          src="/video/marathon-playbook.mp4"
          poster="/video/marathon-playbook.jpg"
          controls
          muted
          playsInline
          preload="metadata"
        />
        <p className="mt-3 max-w-reading text-sm text-fg-muted">{PLAYBOOK_LINE}</p>
      </section>

      <p className="mt-14 max-w-reading">
        <strong>Add a book.</strong> Each read-a-thon is a small open data file (CC BY 4.0). Ran one we don&rsquo;t have? Share it on{" "}
        <a href={SITE.repo} className="link">GitHub</a>.
      </p>
    </div>
  );
}
