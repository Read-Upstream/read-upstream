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
import { RecordDemo } from "@/components/RecordDemo";
import { FeatureCallouts, type Callout } from "@/components/FeatureCallouts";
import { AudienceIcon, PinIcon, RecordIcon, ShelfIcon } from "@/components/ClubIcons";
import { homepageClubs } from "@/lib/db";
import { todayISO } from "@/lib/dates";
import { coverFromId, coverFromIsbn, cachedCover } from "@/lib/covers";
import { UsMap, projectUS, type MapDot, type MapPin } from "@/components/UsMap";
import { listedMarathonEvents, pendingLabel } from "@/lib/marathon-events";
import { AUDIENCE_LABEL, cityOf } from "@/lib/clubs";
import { topTags } from "@/lib/tags";
import { monthLabel } from "@/lib/history";
import { STEPS, FORMAT } from "@/lib/content";
import { BOOK, SOURCES, LEAD_QUOTE, STATS, BOOK_QUOTE, COGNITION_QUOTE, type SourceKey } from "@/data/new-dark-ages";
import { QuoteCarousel } from "@/components/QuoteCarousel";
import booksData from "@/data/books.json";

/** Built ahead and served from Vercel's cache, refreshed at most once a minute, so a click lands at once. Club edits call revalidatePath("/"). */
export const revalidate = 60;

type B = { t: string; a: string; c?: number; isbn?: string; l: string[]; k?: boolean; topic?: string };
type L = { id: string; name: string; by: string; audience: string; url?: string | null };

const START_LABEL = "Start a book club with your community";

const SOURCE_ORDER: SourceKey[] = ["essay", "atus", "naep", "larb"];
const ref = (k: SourceKey) => SOURCE_ORDER.indexOf(k) + 1;

function Ref({ k, onInk = false }: { k: SourceKey; onInk?: boolean }) {
  return (
    <a
      href={`#src-${k}`}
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

function Tool({ n, icon, title, lead, children }: { n: number; icon: ReactNode; title: string; lead: string; children: ReactNode }) {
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
        <div>
          <h3 className="text-headline">{title}</h3>
          <p className="mt-1 max-w-2xl text-lg">{lead}</p>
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

type ClubRead = { t: string; a: string; note: string; rating: number | null; cover: string | null; date: string };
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
        note: m.date_precision === "none" ? c.name : `${c.name} · ${m.date.slice(0, 4)}`,
        rating: m.club_rating ?? m.results.avg_stars,
        cover: m.book_cover_url,
        date: m.date,
      })),
  );
  const recent = [...all].sort((x, y) => y.date.localeCompare(x.date)).slice(0, 2);
  const rest = all.filter((b) => !recent.includes(b)).sort((x, y) => (y.rating ?? 0) - (x.rating ?? 0)).slice(0, 40);
  return centreOut<ClubRead>([recent.reverse(), ...rest.map((b) => [b])]);
}

/** Covers stream in: known ones first, the rest looked up. */
async function ClubRow({ clubs }: { clubs: HomeClub[] }) {
  const { items, center } = clubReads(clubs);
  const covers = await Promise.all(items.map((b) => (b.cover ? Promise.resolve(b.cover) : cachedCover(b.t, b.a))));
  return (
    <BookCarousel
      label="Books existing Read Upstream book clubs have read"
      center={center + 0.5}
      books={items.map((b, i) => ({ t: b.t, a: b.a, src: covers[i], note: b.note }))}
    />
  );
}

function ClubRowFallback({ clubs }: { clubs: HomeClub[] }) {
  const { items, center } = clubReads(clubs);
  return (
    <BookCarousel
      label="Books existing Read Upstream book clubs have read"
      center={center + 0.5}
      books={items.map((b) => ({ t: b.t, a: b.a, src: b.cover, note: b.note }))}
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
          books={books.map((b) => ({ t: b.t, a: b.a, src: coverFromId(b.c) ?? coverFromIsbn(b.isbn), note: note(b) }))}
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
  const stats = clubStats(clubs);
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
        <div className="relative z-10 mx-auto max-w-5xl px-4 pb-44 pt-12 sm:pb-24 sm:pt-20">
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
        <div className="mx-auto grid max-w-5xl gap-6 px-4 py-8 sm:grid-cols-3">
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

      <section className="mx-auto max-w-5xl px-4 pb-12 pt-10" aria-labelledby="why">
        <p className="eyebrow">Why it matters</p>
        <h2 id="why" className="mt-2 max-w-3xl text-title">
          Reading is losing to the feed, and kids are losing the most.
        </h2>
        <p className="serif mt-4 max-w-2xl text-heading leading-snug">The decline of reading is the biggest cultural shift of our time.</p>

        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STATS.map((s) => {
            const Icon = STAT_ICON[s.icon];
            return (
              <li
                key={s.figure}
                className={`flex flex-col rounded-lg border p-5 ${s.highlight ? "border-band bg-band text-on-band" : "border-line bg-surface"}`}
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
                <Cover src={BOOK.cover} title={BOOK.title} author={BOOK.author} className="w-28 text-[12px] shadow-md sm:w-36" />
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
        <div className="mx-auto max-w-5xl px-4">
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

      <section className="mx-auto max-w-5xl px-4 pb-4 pt-14">
        <p className="eyebrow">Our mission</p>
        <h2 id="tools" className="serif mt-2 max-w-3xl text-title">Every tool a book club needs, free and open forever.</h2>
      </section>

      <section className="mx-auto max-w-5xl px-4" aria-labelledby="tools">
        <ol className="mt-4">
          <Tool
            n={1}
            icon={<IconLists className="size-14" />}
            title="Book lists you can trust"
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
            <div className="mt-8 max-w-3xl">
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

            <div id="clubs-map" className="mt-14 scroll-mt-20">
              <UsMap
                className="mx-auto w-full max-w-4xl"
                pins={pins}
                online={stats.all.filter((x) => x.c.online).map((x) => x.c.name)}
                dots={marathonDots}
              />
              {marathons.length > 0 && (
                <p className="mt-2 flex items-center justify-center gap-2 text-sm text-fg-muted">
                  <svg width="14" height="14" viewBox="-10 -10 20 20" aria-hidden="true"><circle r="8" fill="var(--surface)" stroke="var(--fg)" strokeWidth="2" /><circle r="4" fill="var(--accent)" /></svg>
                  Read-a-thon
                </p>
              )}

              <p className="label mt-8">Read Upstream book clubs</p>
              <table className="mt-2 w-full border-y border-line text-left">
                <thead className="sr-only sm:not-sr-only">
                  <tr className="border-b border-line text-sm text-fg-muted">
                    <th scope="col" className="py-2 pr-4 font-semibold">Club</th>
                    <th scope="col" className="hidden py-2 pr-4 font-semibold sm:table-cell">Where</th>
                    <th scope="col" className="hidden py-2 pr-4 font-semibold md:table-cell">Mostly reads</th>
                    <th scope="col" className="py-2"><span className="sr-only">Join</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {stats.all.map(({ c, start }) => {
                    const upcoming = stats.upcoming.some((u) => u.c === c);
                    const focus = topTags([...c.meetings].reverse().map((m) => m.book_title)).map((t) => t.label);
                    const where = c.online ? "Online" : stats.placeOf(c) || "Somewhere new";
                    const when = upcoming ? `Starting ${monthLabel(start!)}` : `Since ${monthLabel(start!)}`;
                    return (
                      <tr key={c.slug} className="align-middle">
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-3">
                            <AudienceIcon audience={c.audience} size={32} />
                            <div className="min-w-0">
                              <Link href={`/c/${c.slug}`} className="serif text-lg leading-tight hover:underline">{c.name}</Link>
                              <p className="text-sm text-fg-muted">
                                {AUDIENCE_LABEL[c.audience]}
                                <span className="sm:hidden"> · {where} · {when}</span>
                              </p>
                              {focus.length > 0 && <p className="text-sm text-fg-muted md:hidden">{focus.join(", ")}</p>}
                            </div>
                          </div>
                        </td>
                        <td className="hidden py-3 pr-4 text-sm sm:table-cell">
                          {where}
                          <span className="block text-fg-muted">{when}</span>
                        </td>
                        <td className="hidden py-3 pr-4 text-sm text-fg-muted md:table-cell">{focus.join(", ")}</td>
                        <td className="py-3 text-right">
                          {upcoming && c.open_signup && (
                            <Link href={`/c/${c.slug}`} className="btn-secondary min-h-10 whitespace-nowrap px-3 text-sm">Sign up</Link>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {marathons.length > 0 && (
                <details className="group mt-6 rounded-lg border border-line bg-surface">
                  <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 font-semibold [&::-webkit-details-marker]:hidden">
                    Read-a-thons ({marathons.length})
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="transition-transform group-open:rotate-180"><path d="M6 9l6 6 6-6" /></svg>
                  </summary>
                  <ul className="divide-y divide-line border-t border-line px-4">
                    {marathons.map((m, i) => (
                      <li key={m.slug ?? `${m.marathonId}-${i}`} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3">
                        <div className="min-w-0">
                          {m.slug ? (
                            <Link href={`/read-a-thons/e/${m.slug}`} className="serif text-lg hover:underline">{m.title}</Link>
                          ) : (
                            <span className="serif text-lg">{m.title}</span>
                          )}
                          <p className="text-sm text-fg-muted">{m.group} · {m.town}</p>
                        </div>
                        <span className="text-sm">{m.datePending ? pendingLabel(m.dateOptions, m.days) : marathonDates(m.startDate, m.days)}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="border-t border-line px-4 py-3 text-sm">
                    <Link href="/read-a-thons" className="link">Plan a read-a-thon</Link>
                  </p>
                </details>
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
          </Tool>

          <Tool
            n={2}
            icon={<IconGoRound className="size-14" />}
            title="A format that works"
            lead="Four steps to get going, and one simple way to run every meeting after that."
          >
            <video
              className="aspect-video w-full max-w-3xl rounded-lg border border-line bg-page"
              src="/video/how-a-club-works.mp4"
              poster="/video/how-a-club-works.jpg"
              controls
              muted
              playsInline
              preload="metadata"
            />
            <details className="group mt-6 max-w-3xl rounded-lg border border-line bg-surface">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 font-semibold [&::-webkit-details-marker]:hidden">
                Read the steps instead
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="transition-transform group-open:rotate-180"><path d="M6 9l6 6 6-6" /></svg>
              </summary>
              <div className="space-y-8 border-t border-line px-4 py-6">
                <StepCards label="Starting a book club" items={STEPS} icons={STEP_ICONS} />
                <StepCards label="How a meeting runs" items={FORMAT} icons={FORMAT_ICONS} />
              </div>
            </details>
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
            icon={<IconRecord className="size-14" />}
            title="Reflection and inspiration"
            lead="A lasting record of everything your club has read, and plenty of ideas for what to read next."
          >
            <RecordDemo
              aside={
                <div className="max-w-md">
                  <FeatureCallouts items={REFLECT} />
                  <p className="mt-6 text-sm text-fg-muted">
                    The phone is the real meeting record form with sample answers. Tap a rating or edit a question. Nothing here is saved.
                  </p>
                </div>
              }
            />
          </Tool>
        </ol>
      </section>

      <section className="mx-auto max-w-5xl px-4 pt-6 pb-8" aria-labelledby="marathons-h">
        <div className="card grid gap-4 p-6 sm:grid-cols-[2fr_1fr] sm:items-center">
          <div>
            <p className="eyebrow">Also free</p>
            <h2 id="marathons-h" className="mt-1 text-headline">Read a whole book aloud, together</h2>
            <p className="mt-2 max-w-2xl">
              The lists help you choose what to read. A read-a-thon is how you read one thing all the way through: a group, one
              voice at a time, cover to cover in a day or a weekend. Plans with done-by times, a pacing calculator and invites.
            </p>
          </div>
          <Link href="/read-a-thons" className="btn-secondary justify-self-start sm:justify-self-end">See the read-a-thons</Link>
        </div>
      </section>

      <section className="relative mt-6 overflow-hidden bg-band py-16 text-on-band" aria-labelledby="start-h">
        <div className="relative z-10 mx-auto max-w-5xl px-4">
          <h2 id="start-h" className="max-w-2xl text-title text-on-band">{START_LABEL}</h2>
          <p className="mt-4 max-w-xl text-lg">
            Three people and a book is enough. We&rsquo;ll set up your book club&rsquo;s page and meeting record. No cost. Completely
            free.
          </p>
          <Link href="/start" className="btn-primary mt-8">Start a book club</Link>
        </div>
        <svg viewBox="0 0 400 200" className="absolute -bottom-6 right-0 h-48 w-auto opacity-40 [mask-image:linear-gradient(to_right,transparent,black_35%)] sm:h-64" aria-hidden="true">
          <g fill="none" stroke="var(--illustration)" strokeWidth="1.4" strokeLinecap="round" transform="rotate(-20 200 100)">
            <g className="flow" style={{ "--wave": 120, "--flow-time": "12s" } as CSSProperties}>
              {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                <path key={i} d={`M-160 ${40 + i * 22} q 30 -7 60 0${" t 60 0".repeat(13)}`} />
              ))}
            </g>
          </g>
        </svg>
      </section>

      <section className="mx-auto max-w-5xl px-4 pt-10" aria-labelledby="sources-h">
        <h2 id="sources-h" className="text-lg">Sources</h2>
        <ol className="mt-2 space-y-1 text-sm text-fg-muted">
          {SOURCE_ORDER.map((k, i) => (
            <li key={k} id={`src-${k}`} className="scroll-mt-4">
              [{i + 1}] <a href={SOURCES[k].url} className="text-fg-muted underline">{SOURCES[k].label}</a>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
