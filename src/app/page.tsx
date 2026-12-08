import Link from "next/link";
import type { ReactNode } from "react";
import { HeroCurrent } from "@/components/Mark";
import {
  CurrentDivider,
  IconChapter,
  IconClock,
  IconEvening,
  IconExample,
  IconFormat,
  IconFriends,
  IconLists,
  IconOpenBook,
  IconPhone,
  IconRecord,
} from "@/components/Icons";
import { Cover } from "@/components/Cover";
import { MeetingHeader } from "@/components/MeetingCard";
import { getChapters } from "@/lib/db";
import { todayISO } from "@/lib/dates";
import { coverFromId, coverFromIsbn } from "@/lib/covers";
import { SITE } from "@/lib/site";
import { STEPS, FORMAT, RECORD_INTRO, RECORD_FIELDS, CHAPTER_PAGE } from "@/lib/content";
import { BOOK, SOURCES, LEAD_QUOTE, STATS, BOOK_QUOTE, type SourceKey } from "@/data/new-dark-ages";
import booksData from "@/data/books.json";

export const dynamic = "force-dynamic";

type B = { t: string; a: string; c?: number; isbn?: string; l: string[]; k?: boolean };
type L = { id: string; name: string; by: string; audience: string };

const START_LABEL = "Start a book club with your community";

const SOURCE_ORDER: SourceKey[] = ["essay", "atus", "naep", "larb"];
const ref = (k: SourceKey) => SOURCE_ORDER.indexOf(k) + 1;

function Ref({ k, onInk = false }: { k: SourceKey; onInk?: boolean }) {
  return (
    <a
      href={`#src-${k}`}
      className={`ml-0.5 align-super text-xs font-semibold no-underline hover:underline ${onInk ? "text-paper/80" : "text-muted"}`}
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

const WHY_CLUB: [typeof IconEvening, string][] = [
  [IconEvening, "One evening a month"],
  [IconFriends, "A few friends who hold you to it"],
  [IconExample, "Kids who see a reader at home"],
];

function Bullet({ children }: { children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="mt-2.5 size-2 shrink-0 rounded-full bg-salmon" aria-hidden="true" />
      <span>{children}</span>
    </li>
  );
}

function Tool({ n, icon, title, lead, children }: { n: number; icon: ReactNode; title: string; lead: string; children: ReactNode }) {
  return (
    <li className="border-t border-rule py-10 first:border-t-0">
      <div className="flex items-start gap-4">
        <div className="relative shrink-0">
          {icon}
          <span
            className="serif absolute -right-2 -top-2 flex size-6 items-center justify-center rounded-full bg-salmon text-sm text-ink"
            aria-hidden="true"
          >
            {n}
          </span>
        </div>
        <div>
          <h3 className="text-2xl sm:text-3xl">{title}</h3>
          <p className="mt-1 max-w-2xl text-lg">{lead}</p>
        </div>
      </div>
      <div className="mt-6">{children}</div>
    </li>
  );
}

function BookRow({ label, books }: { label: string; books: B[] }) {
  return (
    <div>
      <p className="label">{label}</p>
      <ol className="-mx-4 mt-2 flex items-end gap-4 overflow-x-auto px-4 pb-3 [scrollbar-width:thin]">
        {books.map((b) => (
          <li key={b.t} className="w-max shrink-0 text-sm">
            <Cover src={coverFromId(b.c) ?? coverFromIsbn(b.isbn)} title={b.t} author={b.a} natural className="h-44 text-[10px] sm:h-52" />
            <p className="mt-1 max-w-36 leading-tight font-semibold">{b.t}</p>
            <p className="text-xs text-muted">On {b.l.length} lists</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

export default async function Home() {
  const chapters = await getChapters().catch(() => []);
  const today = todayISO();
  const lists = booksData.lists as L[];
  const books = booksData.books as B[];
  const aud = new Map(lists.map((l) => [l.id, l.audience]));
  const on = (b: B, a: string) => b.l.filter((id) => aud.get(id) === a).length;
  const top = (a: "kids" | "adult", keep: (b: B) => boolean) =>
    books
      .filter((b) => keep(b) && on(b, a) > 0)
      .sort((x, y) => on(y, a) - on(x, a) || y.l.length - x.l.length)
      .slice(0, 12);
  const topKids = top("kids", (b) => b.k !== false);
  const topAdults = top("adult", (b) => b.k !== true && !!b.a);

  return (
    <>
      <section className="relative">
        <HeroCurrent />
        <div className="relative z-10 mx-auto max-w-5xl px-4 pb-44 pt-12 sm:pb-24 sm:pt-20">
          <h1 className="max-w-2xl text-[2.6rem] leading-[1.05] sm:text-6xl">Screen addiction is a powerful current.</h1>
          <p className="serif mt-4 max-w-xl text-2xl leading-snug sm:text-3xl">
            Start a book club that swims against it, with a few people who want the same. No cost. Completely free.
          </p>
          <div className="mt-8">
            <Link href="/start" className="btn-primary">{START_LABEL}</Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 pb-12 pt-8" aria-labelledby="why">
        <CurrentDivider className="-ml-2 mb-8" />
        <p className="eyebrow">Why it matters</p>
        <h2 id="why" className="mt-2 max-w-3xl text-3xl leading-tight sm:text-5xl">
          Reading is losing to the feed, and kids are losing the most.
        </h2>
        <p className="serif mt-4 max-w-2xl text-2xl leading-snug">The decline of reading is the biggest cultural shift of our time.</p>

        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STATS.map((s) => {
            const Icon = STAT_ICON[s.icon];
            return (
              <li
                key={s.figure}
                className={`flex flex-col rounded-lg border p-5 ${s.highlight ? "border-ink bg-ink text-paper" : "border-rule bg-card"}`}
              >
                <div className={`self-start ${s.highlight ? "rounded-md bg-paper p-1" : ""}`}>
                  <Icon className="size-10" />
                </div>
                <p className={`serif mt-4 text-4xl leading-none whitespace-nowrap ${s.highlight ? "text-salmon" : "text-ink"}`}>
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

        <figure className="mt-14 border-l-4 border-salmon pl-5 sm:pl-8">
          <blockquote className="serif max-w-3xl text-2xl leading-snug sm:text-3xl">
            &ldquo;{LEAD_QUOTE.before}
            <span className="text-muted">{LEAD_QUOTE.insert}</span>
            {LEAD_QUOTE.after}&rdquo;
          </blockquote>
          <figcaption className="mt-3 text-sm text-muted">
            {BOOK.author}
            <Ref k={LEAD_QUOTE.source} />
          </figcaption>
        </figure>

        <figure className="mt-10 max-w-3xl pl-6 sm:pl-9">
          <blockquote className="serif text-xl leading-snug sm:text-2xl">&ldquo;{BOOK_QUOTE.text}&rdquo;</blockquote>
          <figcaption className="mt-2 text-sm text-muted">
            {BOOK.author},{" "}
            <a href={BOOK.url} className="italic text-muted underline">
              {BOOK.title}
            </a>
            <Ref k={BOOK_QUOTE.source} />
          </figcaption>
        </figure>
      </section>

      <section className="bg-card/70 py-14" aria-labelledby="why-club">
        <div className="mx-auto max-w-5xl px-4">
          <p className="eyebrow">Why start a book club</p>
          <h2 id="why-club" className="serif mt-2 max-w-3xl text-3xl leading-snug sm:text-4xl">
            One evening a month swimming against the societal currents with a few friends who hold you to it. Your kids
            will see what a reader looks like from your example.
          </h2>
          <ul className="mt-10 grid gap-6 sm:grid-cols-3">
            {WHY_CLUB.map(([I, label]) => (
              <li key={label} className="flex items-center gap-4">
                <I className="size-16 shrink-0" />
                <span className="serif text-xl leading-tight">{label}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 pb-4 pt-14">
        <p className="eyebrow">Our mission</p>
        <p className="serif mt-2 max-w-3xl text-2xl leading-snug sm:text-3xl">{SITE.mission}</p>
      </section>

      <section className="mx-auto max-w-5xl px-4" aria-labelledby="tools">
        <CurrentDivider className="-ml-2 my-6" />
        <h2 id="tools" className="text-3xl sm:text-4xl">Free tools to start and run a club</h2>
        <p className="mt-2 max-w-2xl text-muted">No sign-up, no subscription, no ads. Use as much or as little as your club needs.</p>
        <ol className="mt-4">
          <Tool
            n={1}
            icon={<IconLists className="size-14" />}
            title="Book lists you can trust"
            lead="Turn trusted best-book lists on and off. Books rise by how many of your chosen lists agree, so the next pick is never a guess."
          >
            <div className="space-y-6">
              <BookRow label="On the most lists for grown-ups" books={topAdults} />
              <BookRow label="On the most lists for kids" books={topKids} />
            </div>
            <p className="mt-4 text-sm">
              <span className="font-semibold">{lists.length} lists so far:</span>{" "}
              <span className="text-muted">{lists.map((l) => l.name).join(" · ")}</span>
            </p>
            <Link href="/lists" className="btn-secondary mt-5">Choose your lists</Link>
          </Tool>

          <Tool
            n={2}
            icon={<IconFormat className="size-14" />}
            title="A format that works"
            lead="Four steps to get going, and one simple way to run every night after that."
          >
            <video
              className="aspect-video w-full max-w-3xl rounded-lg border border-rule bg-paper"
              src="/video/how-a-club-works.mp4"
              poster="/video/how-a-club-works.jpg"
              controls
              muted
              playsInline
              preload="metadata"
            />
            <details className="mt-4 max-w-3xl">
              <summary className="cursor-pointer font-semibold">Read the steps instead</summary>
              <div className="mt-4 grid gap-8 sm:grid-cols-2">
                <ol className="space-y-3">
                  {STEPS.map((s, i) => (
                    <li key={s.title}>
                      <p className="font-semibold">
                        {i + 1}. {s.title}
                      </p>
                      <p className="mt-0.5">{s.body}</p>
                    </li>
                  ))}
                </ol>
                <div>
                  <p className="font-semibold">How a night runs</p>
                  <ol className="mt-2 list-decimal space-y-2 pl-5">
                    {FORMAT.map((f) => <li key={f}>{f}</li>)}
                  </ol>
                </div>
              </div>
            </details>
          </Tool>

          <Tool
            n={3}
            icon={<IconChapter className="size-14" />}
            title="A page for your chapter"
            lead="One link for everything your club needs to know, so nobody has to dig through a group chat."
          >
            <div className="grid gap-8 sm:grid-cols-2">
              <ul className="space-y-2">
                {CHAPTER_PAGE.map((c) => <Bullet key={c}>{c}</Bullet>)}
              </ul>
              {chapters.length > 0 ? (
                <div className="space-y-4">
                  {chapters.map((c) => {
                    const next = c.meetings.find((m) => m.date >= today);
                    return (
                      <Link key={c.id} href={`/c/${c.slug}`} className="card block p-5 no-underline hover:border-ink">
                        <p className="eyebrow">First chapter</p>
                        <p className="serif mt-1 text-2xl text-ink">{c.name}</p>
                        <p className="text-muted">{c.place}</p>
                        {next && (
                          <div className="mt-4 border-t border-rule pt-4">
                            <p className="mb-2 text-sm font-semibold">Next meeting</p>
                            <MeetingHeader m={next} time={c.meeting_time} />
                          </div>
                        )}
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <Link href="/c/provo-dads" className="btn-secondary self-start">See the Provo chapter</Link>
              )}
            </div>
          </Tool>

          <Tool
            n={4}
            icon={<IconRecord className="size-14" />}
            title="A record of every meeting"
            lead="Two minutes on your phones before you leave. No names, ever."
          >
            <div className="grid gap-8 sm:grid-cols-2">
              <p>{RECORD_INTRO}</p>
              <div className="card self-start p-5">
                <p className="label">What the record keeps</p>
                <ul className="mt-3 space-y-2">
                  {RECORD_FIELDS.map((f) => <Bullet key={f}>{f}</Bullet>)}
                </ul>
              </div>
            </div>
          </Tool>
        </ol>
      </section>

      <section className="relative mt-6 overflow-hidden bg-ink py-16 text-paper" aria-labelledby="start-h">
        <div className="relative z-10 mx-auto max-w-5xl px-4">
          <h2 id="start-h" className="max-w-2xl text-3xl text-paper sm:text-5xl">{START_LABEL}</h2>
          <p className="mt-4 max-w-xl text-lg">
            Three people and a book is enough. We&rsquo;ll set up your chapter page and meeting record. No cost. Completely
            free.
          </p>
          <Link href="/start" className="btn-primary mt-8">Start a book club</Link>
        </div>
        <svg viewBox="0 0 400 200" className="absolute -bottom-6 right-0 h-48 w-auto opacity-40 sm:h-64" aria-hidden="true">
          <g fill="none" stroke="#7A8A92" strokeWidth="1.4" strokeLinecap="round" transform="rotate(-20 200 100)">
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <path key={i} d={`M-40 ${40 + i * 22} q 30 -7 60 0 t 60 0 t 60 0 t 60 0 t 60 0 t 60 0 t 60 0 t 60 0`} />
            ))}
          </g>
        </svg>
      </section>

      <section className="mx-auto max-w-5xl px-4 pt-10" aria-labelledby="sources-h">
        <h2 id="sources-h" className="text-lg">Sources</h2>
        <ol className="mt-2 space-y-1 text-sm text-muted">
          {SOURCE_ORDER.map((k, i) => (
            <li key={k} id={`src-${k}`} className="scroll-mt-4">
              [{i + 1}] <a href={SOURCES[k].url} className="text-muted underline">{SOURCES[k].label}</a>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
