import Link from "next/link";
import type { ReactNode } from "react";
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
  IconOpenBook,
  IconPhone,
  IconPickNext,
  IconPlaceTime,
  IconRate,
  IconRecord,
} from "@/components/Icons";
import { ChapterPreview } from "@/components/ChapterPreview";
import { Cover } from "@/components/Cover";
import { RecordDemo } from "@/components/RecordDemo";
import { getChapters } from "@/lib/db";
import { coverFromId, coverFromIsbn } from "@/lib/covers";
import { STEPS, FORMAT } from "@/lib/content";
import { BOOK, SOURCES, LEAD_QUOTE, STATS, BOOK_QUOTE, type SourceKey } from "@/data/new-dark-ages";
import booksData from "@/data/books.json";

export const dynamic = "force-dynamic";

type B = { t: string; a: string; c?: number; isbn?: string; l: string[]; k?: boolean; topic?: string };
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

const WHY_CLUB: [typeof IconMonthly, string][] = [
  [IconMonthly, "One time per month"],
  [IconFriends, "A few friends who hold you to it"],
  [IconExample, "Kids who see a reader at home"],
];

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
                <span className="serif text-3xl leading-none text-salmon-deep" aria-hidden="true">{i + 1}</span>
              </div>
              <p className="serif mt-3 text-xl leading-tight">{it.title}</p>
              <p className="mt-1.5 text-[0.95rem]">{it.body}</p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function BookRow({ label, by, books, note }: { label: string; by?: string; books: B[]; note: (b: B) => string }) {
  return (
    <div>
      <p className="label">
        {label}
        {by && <span className="font-normal normal-case tracking-normal text-muted"> · {by}</span>}
      </p>
      {/* Full-bleed: the row scrolls edge to edge, but the first book lines up with the text above. */}
      <ol className="mx-[calc(50%-50vw)] mt-2 flex gap-4 overflow-x-auto px-[calc(50vw-50%)] pb-3 [scrollbar-width:thin]">
        {books.map((b) => (
          <li key={b.t} className="w-32 shrink-0 text-sm sm:w-36">
            <Cover src={coverFromId(b.c) ?? coverFromIsbn(b.isbn)} title={b.t} author={b.a} className="w-full text-[10px]" />
            <p className="mt-2 line-clamp-2 min-h-[2.5em] leading-tight" title={b.a ? `${b.t}, ${b.a}` : b.t}>
              <span className="font-semibold">{b.t}</span>
              {b.a && <span className="text-muted"> {b.a}</span>}
            </p>
            <p className="mt-1 line-clamp-1 text-xs text-muted">{note(b)}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

export default async function Home() {
  const chapters = await getChapters().catch(() => []);
  const provo = chapters.find((c) => c.slug === "provo-dads") ?? null;
  const lists = booksData.lists as L[];
  const books = booksData.books as B[];
  const aud = new Map(lists.map((l) => [l.id, l.audience]));
  const on = (b: B, a: string) => b.l.filter((id) => aud.get(id) === a).length;
  const top = (a: "kids" | "adult", keep: (b: B) => boolean) =>
    books
      .filter((b) => keep(b) && on(b, a) > 0)
      .sort((x, y) => on(y, a) - on(x, a) || y.l.length - x.l.length)
      .slice(0, 12);
  const cpf = lists.find((l) => l.id === "21cpf");
  const cpfBooks = books.filter((b) => b.l.includes("21cpf"));
  // Lead with screens, then one topic after another, in the order the list gives them
  const topics = [...new Set(cpfBooks.map((b) => b.topic ?? ""))].sort(
    (x, y) => Number(y.startsWith("Screens")) - Number(x.startsWith("Screens")),
  );
  const trends = topics.flatMap((t) => cpfBooks.filter((b) => (b.topic ?? "") === t));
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

      <section className="mx-auto max-w-5xl px-4 pb-12 pt-10" aria-labelledby="why">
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

        <div className="mt-14">
          <h3 className="text-2xl sm:text-3xl">
            From <span className="italic">{BOOK.title}</span>: Post-Literate Society
          </h3>
          <div className="mt-6 grid gap-8 md:grid-cols-2">
            <figure className="border-l-4 border-salmon pl-5">
              <blockquote className="serif text-xl leading-snug sm:text-2xl">
                &ldquo;{LEAD_QUOTE.before}
                <span className="text-muted">{LEAD_QUOTE.insert}</span>
                {LEAD_QUOTE.after}&rdquo;
              </blockquote>
              <figcaption className="mt-3 text-sm text-muted">
                {BOOK.author}
                <Ref k={LEAD_QUOTE.source} />
              </figcaption>
            </figure>
            <figure className="border-l-4 border-salmon pl-5">
              <blockquote className="serif text-xl leading-snug sm:text-2xl">&ldquo;{BOOK_QUOTE.text}&rdquo;</blockquote>
              <figcaption className="mt-3 text-sm text-muted">
                {BOOK.author},{" "}
                <a href={BOOK.url} className="italic text-muted underline">
                  {BOOK.title}
                </a>
                <Ref k={BOOK_QUOTE.source} />
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      <section className="bg-card/70 py-14" aria-labelledby="why-club">
        <div className="mx-auto max-w-5xl px-4">
          <h2 id="why-club" className="text-3xl sm:text-4xl">Why start a book club</h2>
          <ul className="mt-10 grid gap-6 sm:grid-cols-3">
            {WHY_CLUB.map(([I, label]) => (
              <li key={label} className="flex items-center gap-5">
                <I className="size-24 shrink-0" />
                <span className="serif text-2xl leading-tight sm:text-3xl">{label}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 pb-4 pt-14">
        <p className="eyebrow">Our mission</p>
        <p className="serif mt-2 max-w-3xl text-3xl leading-tight sm:text-5xl">Everything a book club needs, free forever.</p>
      </section>

      <section className="mx-auto max-w-5xl px-4" aria-labelledby="tools">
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
              <BookRow label="On the most lists for grown-ups" books={topAdults} note={(b) => `On ${b.l.length} lists`} />
              {cpf && (
                <BookRow label={cpf.name} by={cpf.by} books={trends} note={(b) => b.topic ?? ""} />
              )}
            </div>
            <p className="mt-4 text-sm">
              <span className="font-semibold">{lists.length} lists so far:</span>{" "}
              <span className="text-muted">{lists.map((l) => l.name).join(" · ")}</span>
            </p>
            <Link href="/lists" className="btn-secondary mt-5">Choose your lists</Link>
          </Tool>

          <Tool
            n={2}
            icon={<IconGoRound className="size-14" />}
            title="A format that works"
            lead="Four steps to get going, and one simple way to run every meeting after that."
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
            <div className="mt-8 space-y-8">
              <StepCards label="Starting a book club" items={STEPS} icons={STEP_ICONS} />
              <StepCards label="How a meeting runs" items={FORMAT} icons={FORMAT_ICONS} />
            </div>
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
            title="A record of every meeting"
            lead="Two minutes on your phones before you leave. No names, ever."
          >
            <RecordDemo />
          </Tool>
        </ol>
      </section>

      <section className="relative mt-6 overflow-hidden bg-ink py-16 text-paper" aria-labelledby="start-h">
        <div className="relative z-10 mx-auto max-w-5xl px-4">
          <h2 id="start-h" className="max-w-2xl text-3xl text-paper sm:text-5xl">{START_LABEL}</h2>
          <p className="mt-4 max-w-xl text-lg">
            Three people and a book is enough. We&rsquo;ll set up your book club&rsquo;s page and meeting record. No cost. Completely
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
