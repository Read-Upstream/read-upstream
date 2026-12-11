import { shareMeta } from "@/lib/share";
import Link from "next/link";
import { Suspense, type CSSProperties, type ReactNode } from "react";
import { HeroCurrent } from "@/components/Mark";
import {
  IconChapter,
  IconClock,
  IconCriteria,
  IconExample,
  IconFriends,
  IconGoRound,
  IconInvite,
  IconLists,
  IconMonthly,
  IconGrowth,
  IconOpenBook,
  IconPhone,
  IconPickNext,
  IconPlaceTime,
  IconRate,
  IconRecord,
} from "@/components/Icons";
import { ChapterPreview } from "@/components/ChapterPreview";
import { BookCarousel } from "@/components/BookCarousel";
import { Cover } from "@/components/Cover";
import { ReadCountLegend } from "@/components/ReadCount";
import { RecordDemo } from "@/components/RecordDemo";
import { FeatureCallouts, type Callout } from "@/components/FeatureCallouts";
import { AudienceIcon, PinIcon, RecordIcon, ShelfIcon } from "@/components/ClubIcons";
import { homepageClubs } from "@/lib/db";
import { todayISO } from "@/lib/dates";
import { catalogCover, cachedCover } from "@/lib/covers";
import { bookByTitle, bookCover, bookHref, titleKey } from "@/lib/books";
import { clubCatalog, type ClubBook } from "@/lib/club-books";
import { UsMap, projectUS, type MapDot, type MapPin } from "@/components/UsMap";
import { listedMarathonEvents, pendingLabel } from "@/lib/marathon-events";
import { dateLabel } from "@/lib/marathon-event-types";
import { AUDIENCE_LABEL, cityOf } from "@/lib/clubs";
import { topTags } from "@/lib/tags";
import { monthLabel } from "@/lib/history";
import { STEPS, FORMAT } from "@/lib/content";
import { BOOK, SOURCES, LEAD_QUOTE, STATS, BOOK_QUOTE, COGNITION_QUOTE, type SourceKey } from "@/data/new-dark-ages";
import { QuoteCarousel } from "@/components/QuoteCarousel";
import { HomeScreenSteps } from "@/components/HomeScreenSteps";
import booksData from "@/data/books.json";

/** Built ahead and served from Vercel's cache, refreshed at most once a minute, so a click lands at once. Club edits call revalidatePath("/"). */
export const revalidate = 60;

/** The layout's title and description; this adds the canonical address and the share card. The words under a
 *  shared link stay the site's own (Jordan, 11 Dec: only the picture changes). */
export const metadata = shareMeta({ path: "/" });

type B = { id: number; t: string; a: string; c?: number; isbn?: string; l: string[]; k?: boolean; topic?: string };
type L = { id: string; name: string; by: string; audience: string; url?: string | null };

/**
 * Section 1's club and read-a-thon rows share one height on wide screens, so the two columns line up row for row.
 * Sign up sits centred in its row, so BTN_GAP puts "Plan a read-a-thon" the same distance below its divider:
 * (row height 7.5rem - button height 2.5rem) / 2 = 2.5rem.
 */
const ROW_H = "md:h-[7.5rem] min-h-[5.5rem]";
const BTN_GAP = "mt-4 md:mt-10";

const START_LABEL = "Start a book club with your community";

const SOURCE_ORDER: SourceKey[] = ["essay", "atus", "naep", "larb"];
const ref = (k: SourceKey) => SOURCE_ORDER.indexOf(k) + 1;

/** The current running off the right edge of a band, from its top corner to its bottom one. */
function StreamEdge() {
  return (
    <svg
      viewBox="0 0 400 300"
      preserveAspectRatio="xMaxYMid slice"
      className="pointer-events-none absolute inset-y-0 right-0 h-full w-2/3 opacity-40 [mask-image:linear-gradient(to_right,transparent,black_45%)] sm:w-1/2"
      aria-hidden="true"
    >
      <g fill="none" stroke="var(--illustration)" strokeWidth="1.4" strokeLinecap="round" transform="rotate(-20 200 150)">
        <g className="flow" style={{ "--wave": 120, "--flow-time": "12s" } as CSSProperties}>
          {Array.from({ length: 24 }, (_, i) => (
            <path key={i} d={`M-220 ${-140 + i * 26} q 30 -7 60 0${" t 60 0".repeat(16)}`} />
          ))}
        </g>
      </g>
    </svg>
  );
}

function Ref({ k, onInk = false }: { k: SourceKey; onInk?: boolean }) {
  return (
    <a
      href={SOURCES[k].url}
      title={SOURCES[k].label}
      target="_blank"
      rel="noopener noreferrer"
      className={`ml-0.5 align-super text-xs font-semibold no-underline hover:underline ${onInk ? "text-on-band/80" : "text-fg-muted"}`}
    >
      [{ref(k)}]
    </a>
  );
}

const STAT_ICON = {
  phone: IconPhone,
  clock: IconClock,
  book: IconOpenBook,
  kid: IconExample,
};

const REFLECT: Callout[] = [
  {
    icon: RecordIcon,
    title: "A record of every meeting",
    body: "Your club's whole history in one place, including books you read before joining Read Upstream: stars, the questions each book raised, and who should read it. Filled in on your phones in two minutes. No names, ever.",
  },
  {
    icon: ShelfIcon,
    title: "A deep look at every listed book",
    body: "Each book on our lists has its own page: which trusted lists recommend it, what clubs thought, reading time and level, and discussion questions where we have them.",
    href: "/books",
    cta: "Browse the books",
  },
  {
    icon: PinIcon,
    title: "Inspiration from other clubs",
    body: "See what other clubs are reading and how they rated it, so your next pick comes from people like you.",
    href: "/clubs",
    cta: "See what clubs are reading",
  },
];

const WHY_CLUB: [typeof IconMonthly, string][] = [
  [IconMonthly, "One routine time"],
  [IconFriends, "Friends who hold you to it"],
  [IconGrowth, "Become a more interesting person"],
  [IconExample, "Positive influence on your kids"],
];

function Tool({
  n,
  icon,
  title,
  lead,
  aside,
  children,
}: {
  n: number;
  icon: ReactNode;
  title: string;
  lead: string;
  /** A note on the right of the title row, such as a legend for what follows. */
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <li className="border-t border-line py-10 first:border-t-0">
      <div className="flex items-start gap-4">
        <div className="relative shrink-0">
          {icon}
          <span
            className="serif absolute -right-2 -top-2 flex size-6 items-center justify-center rounded-full bg-accent text-sm text-fg"
            aria-hidden="true"
          >
            {n}
          </span>
        </div>
        <div className="min-w-0 flex-1 lg:flex lg:items-start lg:justify-between lg:gap-8">
          <div>
            <h3 className="text-headline">{title}</h3>
            <p className="mt-1 max-w-2xl text-lg">{lead}</p>
          </div>
          {aside && <div className="mt-3 lg:mt-2 lg:max-w-72 lg:shrink-0">{aside}</div>}
        </div>
      </div>
      <div className="mt-6">{children}</div>
    </li>
  );
}

const STEP_ICONS = [IconPlaceTime, IconCriteria, IconLists, IconInvite];
const FORMAT_ICONS = [IconRate, IconGoRound, IconPickNext, IconRecord];

function StepCards({ label, items, icons }: { label: string; items: { title: string; body: string }[]; icons: (typeof IconRate)[] }) {
  return (
    <div>
      <h4 className="label text-base">{label}</h4>
      <ol className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((it, i) => {
          const I = icons[i];
          return (
            <li key={it.title} className="card flex flex-col p-5">
              <div className="flex items-center justify-between">
                <I className="size-16" />
                <span className="serif text-headline leading-none text-accent-text" aria-hidden="true">{i + 1}</span>
              </div>
              <p className="serif mt-3 text-subheading leading-tight">{it.title}</p>
              <p className="mt-1.5 text-[0.95rem]">{it.body}</p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/**
 * Shuffle the trend books so no two neighbours share a topic (counting the wrap-around, since the row loops),
 * then turn the order so `centreTitle` sits in the middle. Seeded, so every visit sees the same order.
 */
function mixTopics(list: B[], centreTitle: string): { items: B[]; center: number } {
  for (let seed = 7; seed < 200; seed++) {
    let x = seed;
    const rand = () => ((x = (x * 1103515245 + 12345) % 2147483648) / 2147483648);
    const pools = new Map<string, B[]>();
    for (const b of list) pools.set(b.topic ?? "", [...(pools.get(b.topic ?? "") ?? []), b]);
    for (const pool of pools.values()) pool.sort(() => rand() - 0.5);
    const out: B[] = [];
    let prev = "";
    while (out.length < list.length) {
      // the fullest topic that isn't the last one, ties broken at random
      const options = [...pools.entries()].filter(([t, p]) => p.length && t !== prev);
      if (!options.length) break;
      const most = Math.max(...options.map(([, p]) => p.length));
      const top = options.filter(([, p]) => p.length === most);
      const [t, pool] = top[Math.floor(rand() * top.length)];
      out.push(pool.pop()!);
      prev = t;
    }
    if (out.length !== list.length || out[0].topic === out[out.length - 1].topic) continue;
    const at = Math.max(0, out.findIndex((b) => b.t === centreTitle));
    const half = Math.floor(out.length / 2);
    const turned = out.map((_, i) => out[(at - half + i + out.length) % out.length]);
    return { items: turned, center: half };
  }
  return { items: list, center: 0 };
}

/** Lay groups out so the first sits in the middle, the next to its right, the next to its left, and so on. */
function centreOut<T>(groups: T[][]): { items: T[]; center: number } {
  const left: T[][] = [];
  const right: T[][] = [];
  groups.slice(1).forEach((g, i) => (i % 2 ? left.unshift(g) : right.push(g)));
  const before = left.flat();
  return { items: [...before, ...(groups[0] ?? []), ...right.flat()], center: before.length };
}

type ClubRead = { t: string; a: string; rating: number | null; cover: string | null; date: string };
type HomeClub = Awaited<ReturnType<typeof homepageClubs>>[number];

/** Every book our clubs have read and recorded: the two most recent in the middle, then the best-rated fanning out to either side. */
function clubReads(clubs: HomeClub[]) {
  const today = todayISO();
  const all: ClubRead[] = clubs.flatMap((c) =>
    c.meetings
      .filter((m) => m.date < today && m.book_title)
      .map((m) => ({
        t: m.book_title!,
        a: m.book_author ?? "",
        rating: m.club_rating ?? m.results.avg_stars,
        cover: m.book_cover_url,
        date: m.date,
      })),
  );
  // One tile per book, its latest reading: the badge on the cover says how many times it has been read.
  const once = new Set<string>();
  const books = [...all].sort((x, y) => y.date.localeCompare(x.date)).filter((b) => !once.has(titleKey(b.t)) && once.add(titleKey(b.t)));
  const recent = books.slice(0, 2);
  const rest = books.filter((b) => !recent.includes(b)).sort((x, y) => (y.rating ?? 0) - (x.rating ?? 0)).slice(0, 40);
  return centreOut<ClubRead>([recent.reverse(), ...rest.map((b) => [b])]);
}

/** A club read's book page: the catalog book with that title, or the page a club's addition got (keyed by titleKey). */
function clubReadHref(t: string, added?: Map<string, string>) {
  const hit = bookByTitle(t);
  if (hit) return bookHref(hit);
  const slug = added?.get(titleKey(t.replace(/\s+/g, " ").trim()));
  return slug ? `/books/${slug}` : undefined;
}

/** Covers stream in: known ones first, the rest looked up. */
async function ClubRow({ clubs }: { clubs: HomeClub[] }) {
  const { items, center } = clubReads(clubs);
  const [covers, catalog] = await Promise.all([
    Promise.all(items.map((b) => (b.cover ? Promise.resolve(b.cover) : cachedCover(b.t, b.a)))),
    clubCatalog().catch(() => ({ added: [] as ClubBook[] })),
  ]);
  const added = new Map(catalog.added.map((c) => [c.key, c.slug]));
  return (
    <BookCarousel
      label="Books existing Read Upstream book clubs have read"
      center={center + 0.5}
      books={items.map((b, i) => ({ t: b.t, a: b.a, src: covers[i], href: clubReadHref(b.t, added) }))}
    />
  );
}

function ClubRowFallback({ clubs }: { clubs: HomeClub[] }) {
  const { items, center } = clubReads(clubs);
  return (
    <BookCarousel
      label="Books existing Read Upstream book clubs have read"
      center={center + 0.5}
      books={items.map((b) => ({ t: b.t, a: b.a, src: b.cover, href: clubReadHref(b.t) }))}
    />
  );
}

function BookRow({ label, by, books, center, note }: { label: string; by?: string; books: B[]; center: number; note: (b: B) => string }) {
  const name = by ? `${label}, ${by}` : label;
  return (
    <div>
      <p className="label">
        {label}
        {by && <span className="font-normal normal-case tracking-normal text-fg-muted"> · {by}</span>}
      </p>
      <div className="mt-2">
        <BookCarousel
          label={name}
          center={center}
          books={books.map((b) => {
            const hit = bookByTitle(b.t);
            return { t: b.t, a: b.a, src: catalogCover(b), note: note(b), href: hit ? bookHref(hit) : undefined };
          })}
        />
      </div>
    </div>
  );
}

const countWord = (n: number) => ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"][n] ?? String(n);

const listAnd = (xs: string[]) => (xs.length < 3 ? xs.join(" and ") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

/** "Fri, Jan 1 to Sat, Jan 2, 2027" or "Sun, Dec 20, 2026". */
function marathonDates(start: string, days: number) {
  const at = (iso: string) => new Date(`${iso}T12:00:00Z`);
  const end = at(start);
  end.setUTCDate(end.getUTCDate() + Math.max(1, days) - 1);
  const day = (d: Date) => d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
  const year = end.getUTCFullYear();
  return days > 1 ? `${day(at(start))} to ${day(end)}, ${year}` : `${day(at(start))}, ${year}`;
}

/** When a club started: the month it says it began meeting, or its first meeting. */
function startOf(c: HomeClub) {
  return c.founded ?? c.meetings[0]?.date ?? null;
}

/**
 * The homepage's club numbers, straight from the clubs themselves, so they grow as clubs meet and new ones join.
 * A club whose first meeting is still ahead shows as "Starting …" in the list, and counts in the ribbon too
 * (Jordan, 10 Dec: count scheduled clubs that haven't begun yet).
 */
function clubStats(clubs: HomeClub[]) {
  const today = todayISO();
  const withStart = clubs.map((c) => ({ c, start: startOf(c) })).filter((x) => x.start);
  const started = withStart.filter((x) => x.start! < today || x.c.meetings.some((m) => m.date <= today)).sort((x, y) => x.start!.localeCompare(y.start!));
  const upcoming = withStart.filter((x) => !started.includes(x)).sort((x, y) => x.start!.localeCompare(y.start!));
  const books = clubs.reduce((n, c) => n + c.meetings.filter((m) => m.date < today && m.book_title).length, 0);
  const placeOf = (c: HomeClub) => (c.online ? "Online" : c.town ?? "");
  const all = [...started, ...upcoming];
  const towns = [...new Set(all.filter((x) => !x.c.online).map((x) => x.c.town ?? "").filter(Boolean))];
  const online = all.filter((x) => x.c.online).length;
  const where = online ? (towns.length ? `${listAnd(towns)}, plus ${countWord(online)} online` : `${countWord(online)} online`) : listAnd(towns);
  return { started, upcoming, all, books, where, first: started[0] ?? null, placeOf };
}


export default async function Home() {
  const [clubs, marathons] = await Promise.all([homepageClubs().catch(() => []), listedMarathonEvents().catch(() => [])]);
  const marathonDots: MapDot[] = marathons.flatMap((m) => {
    const xy = m.lat != null && m.lng != null ? projectUS(m.lat, m.lng) : null;
    return xy ? [{ x: xy[0], y: xy[1], label: m.town }] : [];
  });
  const provo = clubs.find((c) => c.slug === "provo-dads") ?? null;
  // Step 5 demos the record with the online club (Jordan, 10 Dec).
  const virtualClub = clubs.find((c) => c.slug === "read-upstream-parents") ?? clubs.find((c) => c.online) ?? provo;
  const stats = clubStats(clubs);
  // Up to 5 clubs, longest-standing first; past that, /clubs lists them all. As many read-a-thons as clubs.
  const shownClubs = stats.all.slice(0, 5);
  const shownMarathons = marathons.slice(0, Math.max(shownClubs.length, 1));
  const pins: MapPin[] = stats.started.flatMap(({ c }) => {
    const xy = c.pin ? projectUS(c.pin.lat, c.pin.lng) : null;
    if (!xy) return [];
    const left = xy[0] < 300;
    return [{ x: xy[0], y: xy[1], label: c.town ? cityOf(c.town) : c.name, ...(left ? { dx: -28, anchor: "end" as const } : {}) }];
  });
  const lists = booksData.lists as L[];
  const books = booksData.books as B[];
  const aud = new Map(lists.map((l) => [l.id, l.audience]));
  const on = (b: B, a: string) => b.l.filter((id) => aud.get(id) === a).length;
  const top = (a: "kids" | "adult", keep: (b: B) => boolean) =>
    books
      .filter((b) => keep(b) && on(b, a) > 0)
      .sort((x, y) => on(y, a) - on(x, a) || y.l.length - x.l.length)
      .slice(0, 31);
  const cpf = lists.find((l) => l.id === "21cpf");
  // "Cheap Sex" stays on /lists but not on the homepage, where a cover can land mid-screen (Jordan, 9 Dec).
  const HOME_SKIP = new Set(["Cheap Sex"]);
  const cpfBooks = books.filter((b) => b.l.includes("21cpf") && !HOME_SKIP.has(b.t));
  // Lead with screens, then one topic after another, in the order the list gives them
  const trends = mixTopics(cpfBooks, "10 to 25");
  const noteworthy = ["oedb-50", "bestsellers", "britannica-12", "aom-100"]
    .map((id) => lists.find((l) => l.id === id))
    .filter((l): l is L => !!l);
  const adults = centreOut(top("adult", (b) => b.k !== true && !!b.a).map((b) => [b]));

  return (
    <>
      <section className="relative">
        <HeroCurrent />
        <div className="page relative z-10 pb-44 pt-12 sm:pb-24 sm:pt-20">
          <h1 className="max-w-2xl text-display">Screen addiction is a powerful current.</h1>
          <p className="serif mt-4 max-w-xl text-heading leading-snug sm:text-headline">
            Start a book club that swims against it, with a few people who want the same. No cost. Completely free.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/start" className="btn-primary">{START_LABEL}</Link>
            <Link href="/bring" className="btn-secondary">Bring your club</Link>
          </div>
          <p className="mt-3 text-fg-muted">Already in a book club? Bring it here.</p>
        </div>
      </section>

      {stats.first && <section className="border-y border-line bg-surface/70" aria-label="Read Upstream clubs so far">
        <div className="page grid gap-6 py-8 sm:grid-cols-3">
          <div>
            <p className="serif text-headline leading-none">
              {stats.all.length} {stats.all.length === 1 ? "club" : "clubs"} so far
            </p>
            <p className="mt-2 text-sm text-fg-muted">
              {stats.where.replace(/^./, (x) => x.toUpperCase())}.{" "}
              {stats.upcoming.length > 0 &&
                (stats.upcoming.length === 1
                  ? `One starts in ${monthLabel(stats.upcoming[0].start!)}. `
                  : `${countWord(stats.upcoming.length).replace(/^./, (x) => x.toUpperCase())} start soon. `)}
              <a href="#clubs-map" className="underline underline-offset-2">See them on the map</a>.
            </p>
          </div>
          <div>
            <p className="serif text-headline leading-none">{stats.books} {stats.books === 1 ? "book" : "books"}</p>
            <p className="mt-2 text-sm text-fg-muted">read together and recorded by our clubs, with ratings.</p>
          </div>
          <div>
            <p className="serif text-headline leading-none">Since {stats.first.start!.slice(0, 4)}</p>
            <p className="mt-2 text-sm text-fg-muted">
              The longest-standing book club on Read Upstream is {stats.first.c.name}
              {stats.first.c.online ? ", online" : stats.first.c.town ? ` in ${stats.first.c.town}` : ""}.
            </p>
          </div>
        </div>
      </section>}

      <section className="page pb-12 pt-10" aria-labelledby="why">
        <p className="eyebrow">Why it matters</p>
        <h2 id="why" className="mt-2 max-w-reading text-title">
          Reading is losing to the feed, and kids are losing the most.
        </h2>
        <p className="serif mt-4 max-w-2xl text-heading leading-snug">The decline of reading is the biggest cultural shift of our time.</p>

        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STATS.map((s) => {
            const Icon = STAT_ICON[s.icon];
            return (
              <li
                key={s.figure}
                className={`flex flex-col rounded-lg border p-5 ${s.highlight ? "band border-band" : "border-line bg-surface"}`}
              >
                <div className={`self-start ${s.highlight ? "rounded-md bg-page p-1" : ""}`}>
                  <Icon className="size-10" />
                </div>
                <p className={`serif mt-4 text-headline leading-none whitespace-nowrap ${s.highlight ? "text-accent" : "text-fg"}`}>
                  {s.figure}
                </p>
                <p className="mt-3">
                  {s.body}
                  <Ref k={s.source} onInk={s.highlight} />
                </p>
              </li>
            );
          })}
        </ul>

        <div className="mt-14">
          <QuoteCarousel
            label={`Quotes from ${BOOK.title}`}
            cover={
              <a href={BOOK.url} aria-label={`${BOOK.title} by ${BOOK.author}`}>
                <Cover src={bookCover(BOOK.title, BOOK.cover)} title={BOOK.title} author={BOOK.author} className="w-28 shadow-md sm:w-36" />
              </a>
            }
            slides={[
              {
                quote: (
                  <>
                    &ldquo;{LEAD_QUOTE.before}
                    <span className="text-fg-muted">{LEAD_QUOTE.insert}</span>
                    {LEAD_QUOTE.after}&rdquo;
                  </>
                ),
                caption: (
                  <>
                    {BOOK.author}
                    <Ref k={LEAD_QUOTE.source} />
                  </>
                ),
              },
              {
                quote: <>&ldquo;{BOOK_QUOTE.text}&rdquo;</>,
                caption: (
                  <>
                    {BOOK.author}, <span className="italic">{BOOK.title}</span>
                    <Ref k={BOOK_QUOTE.source} />
                  </>
                ),
              },
              {
                quote: <>&ldquo;{COGNITION_QUOTE.text}&rdquo;</>,
                caption: (
                  <>
                    {BOOK.author}
                    <Ref k={COGNITION_QUOTE.source} />
                  </>
                ),
              },
            ]}
          />
        </div>
      </section>

      <section className="bg-surface/70 py-14" aria-labelledby="why-club">
        <div className="page">
          <h2 id="why-club" className="text-headline">Why start a book club</h2>
          <ul className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {WHY_CLUB.map(([I, label]) => (
              <li key={label} className="flex items-center gap-4 lg:flex-col lg:items-start lg:gap-3">
                <I className="size-16 shrink-0" />
                <h3 className="text-subheading">{label}</h3>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="page pb-4 pt-14">
        <p className="eyebrow">Our mission</p>
        <h2 id="tools" className="serif mt-2 max-w-reading text-title">Every tool a book club needs, free and open forever.</h2>
        <p className="mt-4 max-w-2xl text-lg">
          Read Upstream is open source: anyone can read its code and use its book data, and{" "}
          <Link href="/developers" className="link">developers can build on it</Link>.
        </p>
      </section>

      <section className="page" aria-labelledby="tools">
        <ol className="mt-4">
          <Tool
            n={1}
            icon={<IconFriends className="size-14" />}
            title="Tried and true solutions and tools"
            lead="Book clubs and read-a-thons already running on Read Upstream, using the same free tools you get."
          >
            <div id="clubs-map" className="scroll-mt-20">
              <UsMap
                className="mx-auto w-full max-w-4xl"
                pins={pins}
                online={stats.all.filter((x) => x.c.online).map((x) => x.c.name)}
                dots={marathonDots}
              />
              <p className="mt-2 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-sm text-fg-muted">
                <span className="flex items-center gap-2">
                  <svg width="14" height="18" viewBox="-12 -34 24 36" aria-hidden="true">
                    <path d="M0 0 c-1.8 -6.5 -11 -12 -11 -21 a11 11 0 0 1 22 0 c0 9 -9.2 14.5 -11 21 Z" fill="var(--accent)" stroke="var(--fg)" strokeWidth="2" strokeLinejoin="round" />
                    <circle cx="0" cy="-21" r="4" fill="var(--surface)" stroke="var(--fg)" strokeWidth="1.6" />
                  </svg>
                  Book club
                </span>
                {marathons.length > 0 && (
                  <span className="flex items-center gap-2">
                    <svg width="14" height="14" viewBox="-10 -10 20 20" aria-hidden="true"><circle r="8" fill="var(--surface)" stroke="var(--fg)" strokeWidth="2" /><circle r="4" fill="var(--accent)" /></svg>
                    Read-a-thon
                  </span>
                )}
              </p>

              <div className="mt-8 grid gap-10 md:grid-cols-[2fr_1fr]">
                <div>
                  <h3 className="serif text-subheading">Read Upstream book clubs</h3>
                  <ul className="mt-2 divide-y divide-line border-y border-line">
                    {shownClubs.map(({ c, start }) => {
                      const upcoming = stats.upcoming.some((u) => u.c === c);
                      const focus = topTags([...c.meetings].reverse().map((m) => m.book_title)).map((t) => t.label);
                      const where = c.online ? "Online" : stats.placeOf(c) || "Somewhere new";
                      const when = upcoming ? `Starting ${monthLabel(start!)}` : `Since ${monthLabel(start!)}`;
                      return (
                        <li key={c.slug} className={`flex items-center gap-3 py-3 ${ROW_H}`}>
                          <AudienceIcon audience={c.audience} size={32} />
                          <div className="min-w-0 flex-1">
                            <Link href={`/c/${c.slug}`} className="serif text-lg leading-tight hover:underline">{c.name}</Link>
                            <p className="text-sm text-fg-muted">{AUDIENCE_LABEL[c.audience]} · {where} · {when}</p>
                            {focus.length > 0 && <p className="text-sm text-fg-muted">Mostly reads {focus.join(", ")}</p>}
                          </div>
                          {upcoming && c.open_signup && (
                            <Link href={`/c/${c.slug}`} className="btn-secondary btn-sm shrink-0 whitespace-nowrap">Sign up</Link>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                  {stats.all.length > shownClubs.length && (
                    <p className="mt-3 text-sm">
                      <Link href="/clubs" className="link">See all {stats.all.length} book clubs</Link>
                    </p>
                  )}
                  <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
                    <Link href="/start" className="btn-primary">
                      {START_LABEL}
                    </Link>
                    <p className="text-fg-muted">
                      Already in a book club? <Link href="/bring" className="link">Bring it here</Link>.{" "}
                      <Link href="/clubs" className="link">See what clubs are reading</Link>.
                    </p>
                  </div>
                </div>

                <div>
                  <h3 className="serif text-subheading">Upcoming read-a-thons</h3>
                  {shownMarathons.length > 0 ? (
                    <ul className="mt-2 divide-y divide-line border-y border-line">
                      {shownMarathons.map((m, i) => (
                        <li key={m.slug ?? `${m.marathonId}-${i}`} className={`flex flex-col justify-center py-3 ${ROW_H}`}>
                          {m.slug ? (
                            <Link href={`/read-a-thons/e/${m.slug}`} className="serif text-lg leading-tight hover:underline">{m.title}</Link>
                          ) : (
                            <span className="serif text-lg leading-tight">{m.title}</span>
                          )}
                          <p className="text-sm text-fg-muted">{m.group} · {m.town}</p>
                          <p className="text-sm text-fg-muted">{m.monthOnly ? dateLabel(m.startDate, 1, true) : marathonDates(m.startDate, m.days)}</p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className={`mt-2 flex items-center border-y border-line py-3 text-sm text-fg-muted ${ROW_H}`}>None scheduled yet.</p>
                  )}
                  <Link href="/read-a-thons" className={`btn-secondary btn-sm whitespace-nowrap ${BTN_GAP}`}>
                    {marathons.length > shownMarathons.length ? `See all ${marathons.length} read-a-thons` : "Plan a read-a-thon"}
                  </Link>
                </div>
              </div>

            </div>
          </Tool>

          <Tool
            n={2}
            icon={<IconLists className="size-14" />}
            title="Book lists you can trust"
            aside={<ReadCountLegend />}
            lead="Turn trusted best-book lists on and off. Books rise by how many of your chosen lists agree, so the next pick is never a guess."
          >
            <div className="space-y-6">
              <BookRow label="On the most lists for grown-ups" books={adults.items} center={adults.center} note={(b) => `On ${b.l.length} lists`} />
              {cpf && (
                <BookRow label={cpf.name} by={cpf.by} books={trends.items} center={trends.center} note={(b) => b.topic ?? ""} />
              )}
              <div>
                <p className="label">Books existing Read Upstream book clubs have read</p>
                <div className="mt-2">
                  <Suspense fallback={<ClubRowFallback clubs={clubs} />}>
                    <ClubRow clubs={clubs} />
                  </Suspense>
                </div>
              </div>
            </div>
            <div className="mt-8 max-w-reading">
              <p className="label">Some of the {lists.length} lists so far</p>
              <ul className="mt-2 divide-y divide-line border-y border-line">
                {noteworthy.map((l) => (
                  <li key={l.id} className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
                    {l.url ? (
                      <a href={l.url} className="serif text-lg leading-snug underline decoration-line underline-offset-4 hover:decoration-fg">
                        {l.name}
                      </a>
                    ) : (
                      <span className="serif text-lg leading-snug">{l.name}</span>
                    )}
                    <span className="shrink-0 text-sm text-fg-muted">{l.by}</span>
                  </li>
                ))}
                <li className="py-3">
                  <Link href="/lists" className="font-semibold underline underline-offset-4">
                    And {lists.length - noteworthy.length} more
                  </Link>
                </li>
              </ul>
            </div>
            <Link href="/lists" className="btn-secondary mt-5">Choose your lists</Link>

          </Tool>

          <Tool
            n={3}
            icon={<IconChapter className="size-14" />}
            title="A page for your book club"
            lead="One link for everything your club needs to know, so nobody has to dig through a group chat."
          >
            <ChapterPreview chapter={provo} />
          </Tool>

          <Tool
            n={4}
            icon={<IconGoRound className="size-14" />}
            title="A format that works"
            lead="Four steps to get going, and one simple way to run every meeting after that."
          >
            <video
              className="aspect-video w-full max-w-reading rounded-lg border border-line bg-page"
              src="/video/how-a-club-works.mp4"
              poster="/video/how-a-club-works.jpg"
              controls
              muted
              playsInline
              preload="metadata"
            />
            <details className="disclosure mt-6 max-w-reading">
              <summary>Read the steps instead</summary>
              <div className="space-y-8 border-t border-line pt-6">
                <StepCards label="Starting a book club" items={STEPS} icons={STEP_ICONS} />
                <StepCards label="How a meeting runs" items={FORMAT} icons={FORMAT_ICONS} />
              </div>
            </details>
          </Tool>

          <Tool
            n={5}
            icon={<IconRecord className="size-14" />}
            title="Reflection and inspiration"
            lead="A lasting record of everything your club has read, and plenty of ideas for what to read next."
          >
            <RecordDemo
              chapter={virtualClub}
              aside={
                <div className="max-w-md">
                  <FeatureCallouts items={REFLECT} />
                  <p className="mt-6 text-sm text-fg-muted">
                    The phone shows the real meeting record form that members fill in after each meeting. Scroll it to see the whole record.
                  </p>
                </div>
              }
            />
          </Tool>
        </ol>
      </section>

      {/* The last two bands share one current, so it runs unbroken from the top of the first to the bottom of the second.
          -mb-12 cancels the footer's top margin here, so the white band meets the footer with no gap. */}
      <div className="relative mt-6 -mb-12 overflow-hidden">
        <section className="band py-16" aria-labelledby="marathons-h">
          <div className="page relative z-10">
            <p className="eyebrow !text-on-band/70">Also free</p>
            <h2 id="marathons-h" className="mt-2 max-w-2xl text-title text-on-band">Read a whole book aloud, together</h2>
            <p className="mt-4 max-w-xl text-lg">
              The lists help you choose what to read. A read-a-thon is how you read one thing all the way through: a group, one voice
              at a time, cover to cover in a day or a weekend. Plans with done-by times, a pacing calculator and invites.
            </p>
            <Link href="/read-a-thons" className="btn-secondary mt-8">
              See the read-a-thons
            </Link>
          </div>
        </section>

        <section className="border-t border-line bg-surface py-16" aria-labelledby="start-h">
          <div className="page relative z-10 grid gap-10 md:grid-cols-[1fr_1fr] md:items-start">
            <div>
              <h2 id="start-h" className="max-w-2xl text-title">{START_LABEL}</h2>
              <p className="mt-4 max-w-xl text-lg">
                Three people and a book is enough. We&rsquo;ll set up your book club&rsquo;s page and meeting record. No cost. Completely
                free.
              </p>
              <Link href="/start" className="btn-primary mt-8">Start a book club</Link>
            </div>
            {/* Until there's a Read Upstream app: how to put the site on a phone's home screen (was /home-screen). */}
            <div id="home-screen" className="scroll-mt-20">
              <HomeScreenSteps />
            </div>
          </div>
        </section>
        <StreamEdge />
      </div>
    </>
  );
}
