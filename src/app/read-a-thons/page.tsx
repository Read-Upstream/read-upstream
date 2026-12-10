import Link from "next/link";
import type { Metadata } from "next";
import { MARATHONS, fmtHours, readingHours, type Marathon } from "@/lib/marathons";
import { PLAYBOOK_LINE } from "@/data/marathon-content";
import { SITE } from "@/lib/site";
import { listedMarathonEvents, pendingLabel } from "@/lib/marathon-events";
import { dateLabel } from "@/lib/marathon-event-types";
import { bookByTitle, coverFor } from "@/lib/books";
import { cachedCover, coverShape, foundCover } from "@/lib/covers";
import { Cover } from "@/components/Cover";
import { FeatureCallouts, type Callout } from "@/components/FeatureCallouts";
import { ClockIcon, ShareIcon, WallChartIcon } from "@/components/ClubIcons";

export const revalidate = 600;

export const metadata: Metadata = {
  title: "Read-a-thons",
  description:
    "Read a whole book aloud together in a day or a weekend. Free plans with done-by times, a pacing calculator and invites.",
};

const SHELVES: Marathon["shelf"][] = ["Seasonal", "Scripture", "Classics", "Kids today"];

/** Month and day each season peaks, so the Seasonal shelf starts with whichever comes next. */
const SEASON_AT: Record<string, [number, number]> = {
  "New Year's Eve": [12, 31],
  "Black History Month": [2, 1],
  "Valentine's Day": [2, 14],
  Spring: [3, 20],
  Easter: [4, 5],
  "Fourth of July": [7, 4],
  Summer: [6, 21],
  Halloween: [10, 31],
  "Veterans Day": [11, 11],
  Thanksgiving: [11, 26],
  Christmas: [12, 25],
};
function daysUntil(season: string | undefined, now: Date) {
  const [m, d] = SEASON_AT[season ?? ""] ?? [12, 31];
  const t = Date.UTC(now.getUTCFullYear(), m - 1, d);
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return (t >= today ? t - today : t + 365 * 864e5 - today) / 864e5;
}

/** The read-a-thon's own found cover, else the catalog book's (newest edition), else Open Library then Google Books (cached a month). */
async function coverOf(m: Marathon) {
  const found = foundCover(`m:${m.id}`);
  if (found) return found.u;
  const b = bookByTitle(m.title);
  const known = b ? coverFor(b) : null;
  if (known) return known;
  if (m.shelf === "Scripture") return null;
  return cachedCover(m.title, m.tradition);
}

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

const TOP: Callout[] = [
  {
    icon: WallChartIcon,
    title: "A wall chart with a done-by time for every chunk",
    body: "Every book is cut into reading chunks. Print it and hang it up, so everyone can see where you are and when you'll finish.",
  },
  {
    icon: ClockIcon,
    title: "Pacing that stretches to fit",
    body: "Set your hours and breaks and the times adjust. Fall behind and re-plan from wherever you are.",
  },
  {
    icon: ShareIcon,
    title: "One invite collects every reply",
    body: "Offer a few dates and share one link. Families vote on a date and say who's coming, and you get the headcount.",
  },
];

const OTHER = [
  "Overnight and chaperone details on the invite",
  "A message to paste and a QR code to share",
  "Time a reader to work out your pace",
  "Setup notes and a plan for finishing together",
  "List it on the map or keep it private",
  "A private organizer link to manage replies",
  "A video playbook for running one",
];

export default async function MarathonsPage() {
  const upcoming = await listedMarathonEvents();
  const covers = new Map(await Promise.all(MARATHONS.map(async (m) => [m.id, await coverOf(m)] as const)));
  const now = new Date();
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <p className="eyebrow">Read-a-thons</p>
      <h1 className="mt-2 max-w-3xl text-title">Read a whole book aloud, together</h1>
      <p className="mt-4 max-w-2xl text-lg">
        One book, cover to cover, in a day or a weekend. One voice at a time, and everyone reads. The{" "}
        <Link href="/lists" className="link">book lists</Link> help you choose; a read-a-thon is how you read one together.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/read-a-thons/invite" className="btn-primary">Plan one and invite people</Link>
        <a href="#playbook" className="btn-secondary">How to run one</a>
      </div>

      {upcoming.length > 0 && (
        <section className="mt-10" aria-labelledby="upcoming-h">
          <h2 id="upcoming-h" className="text-headline">Coming up</h2>
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {upcoming.map((e, i) => {
              const inner = (
                <>
                  <span className="serif text-subheading leading-tight">{e.title}</span>
                  <span className="block text-sm text-fg-muted">
                    {e.datePending ? pendingLabel(e.dateOptions, e.days) : dateLabel(e.startDate, e.days)} · {e.group} · {e.town}
                  </span>
                </>
              );
              return (
                <li key={e.slug ?? `private-${i}`} className="py-3">
                  {e.slug ? (
                    <Link href={`/read-a-thons/e/${e.slug}`} className="block no-underline hover:underline">{inner}</Link>
                  ) : (
                    inner
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {SHELVES.map((shelf) => (
        <section key={shelf} className="mt-10" aria-labelledby={`shelf-${shelf}`}>
          <h2 id={`shelf-${shelf}`} className="text-headline">{shelf}</h2>
          <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4 lg:grid-cols-6">
            {shelfOf(shelf, now).map((m) => (
              <li key={m.id} className="flex flex-col text-sm">
                <Link href={`/read-a-thons/${m.id}`} className="group block flex-1 no-underline">
                  <Cover
                    src={covers.get(m.id)}
                    credit={foundCover(`m:${m.id}`)?.cr}
                    shape={shapeOfCover(m)}
                    title={m.title}
                    author={m.shelf === "Scripture" ? null : m.tradition}
                    className="w-full text-[10px] transition-opacity group-hover:opacity-90"
                  />
                  {m.season && <p className="eyebrow mt-2">{m.season}</p>}
                  <p className={`${m.season ? "mt-0.5" : "mt-2"} line-clamp-2 leading-tight font-semibold group-hover:underline`}>{m.title}</p>
                  <p className="mt-1 text-xs text-fg-muted">
                    {m.estimated ? "About " : ""}
                    {fmtHours(readingHours(m.words))} hours · {m.presets[0].name}
                  </p>
                </Link>
                <Link href={`/read-a-thons/invite?book=${m.id}`} className="btn-secondary btn-sm mt-3 self-start">Organize it</Link>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <section className="mt-14" aria-labelledby="tools-h">
        <h2 id="tools-h" className="text-headline">Free tools</h2>
        <div className="mt-6 max-w-3xl">
          <FeatureCallouts items={TOP} more={OTHER} />
        </div>
      </section>

      <section id="playbook" className="mt-14 scroll-mt-6" aria-labelledby="playbook-h">
        <h2 id="playbook-h" className="text-headline">How to run one</h2>
        <video
          className="mt-4 aspect-video w-full max-w-3xl rounded-lg border border-line bg-page"
          src="/video/marathon-playbook.mp4"
          poster="/video/marathon-playbook.jpg"
          controls
          muted
          playsInline
          preload="metadata"
        />
        <p className="mt-3 max-w-3xl text-sm text-fg-muted">{PLAYBOOK_LINE}</p>
      </section>

      <p className="mt-14 max-w-3xl">
        <strong>Add a book.</strong> Each read-a-thon is a small open data file (CC BY 4.0). Ran one we don&rsquo;t have? Share it on{" "}
        <a href={SITE.repo} className="link">GitHub</a>.
      </p>
    </div>
  );
}
