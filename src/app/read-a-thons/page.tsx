import Link from "next/link";
import type { Metadata } from "next";
import { MARATHONS, fmtHours, readingHours, type Marathon } from "@/lib/marathons";
import { PLAYBOOK_LINE } from "@/data/marathon-content";
import { SITE } from "@/lib/site";
import { listedMarathonEvents } from "@/lib/marathon-events";
import { dateLabel } from "@/lib/marathon-event-types";
import { bookByTitle, coverFor } from "@/lib/books";
import { cachedCover, coverShape, foundCover } from "@/lib/covers";
import { Cover } from "@/components/Cover";

export const revalidate = 600;

export const metadata: Metadata = {
  title: "Read-a-thons",
  description:
    "Read a whole book aloud together in a day or a weekend. Free plans with done-by times, a pacing calculator and invites.",
};

const SHELVES: Marathon["shelf"][] = ["Seasonal", "Scripture", "Classics", "Kids today"];

/** Month and day each season peaks, so the Seasonal shelf starts with whichever comes next. */
const SEASON_AT: Record<string, [number, number]> = { Christmas: [12, 25], Spring: [4, 1], Summer: [7, 1], Halloween: [10, 31] };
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
  const ms = MARATHONS.filter((m) => m.shelf === shelf);
  return shelf === "Seasonal" ? ms.sort((a, b) => daysUntil(a.season, now) - daysUntil(b.season, now)) : ms;
}

const TOOLS = [
  ["Wall chart", "Every book cut into chunks, each with a done-by time to print."],
  ["Pacing", "Set your hours and breaks; the times stretch to fit. Behind? Re-plan from where you are."],
  ["Invites", "Date options, place, overnight and chaperones. Families reply; you get the headcount."],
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
                    {dateLabel(e.startDate, e.days)} · {e.group} · {e.town}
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
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TOOLS.map(([t, d]) => (
            <li key={t} className="card p-5">
              <p className="serif text-subheading">{t}</p>
              <p className="mt-1 text-sm">{d}</p>
            </li>
          ))}
        </ul>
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
