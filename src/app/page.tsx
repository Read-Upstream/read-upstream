import Link from "next/link";
import { CurrentBand } from "@/components/Mark";
import { Cover } from "@/components/Cover";
import { InterestForm } from "@/components/InterestForm";
import { MeetingHeader } from "@/components/MeetingCard";
import { getChapters } from "@/lib/db";
import { todayISO } from "@/lib/dates";
import { coverFromId, coverFromIsbn } from "@/lib/covers";
import { SITE } from "@/lib/site";
import { STEPS, FORMAT, RECORD_INTRO, RECORD_FIELDS, CHAPTER_PAGE } from "@/lib/content";
import { BOOK, SOURCES, LEAD_QUOTE, STATS, QUOTES, POINTS, type SourceKey } from "@/data/new-dark-ages";
import booksData from "@/data/books.json";

export const dynamic = "force-dynamic";

type B = { t: string; a: string; c?: number; isbn?: string; l: string[]; k?: boolean };
type L = { id: string; name: string; by: string; audience: string };

const SOURCE_ORDER = Object.keys(SOURCES) as SourceKey[];
const ref = (k: SourceKey) => SOURCE_ORDER.indexOf(k) + 1;

function Ref({ k }: { k: SourceKey }) {
  return (
    <a href={`#src-${k}`} className="ml-0.5 align-super text-xs font-semibold text-muted no-underline hover:underline">
      [{ref(k)}]
    </a>
  );
}

function Tool({ n, title, lead, children }: { n: number; title: string; lead: string; children: React.ReactNode }) {
  return (
    <li className="border-t border-rule py-10 first:border-t-0 sm:grid sm:grid-cols-[3rem_1fr] sm:gap-4">
      <span className="serif block text-4xl leading-none text-salmon-deep" aria-hidden="true">{n}</span>
      <div>
        <h3 className="mt-2 text-2xl sm:mt-0 sm:text-3xl">{title}</h3>
        <p className="mt-2 max-w-2xl text-lg">{lead}</p>
        <div className="mt-6">{children}</div>
      </div>
    </li>
  );
}

export default async function Home() {
  const chapters = await getChapters().catch(() => []);
  const today = todayISO();
  const lists = booksData.lists as L[];
  const books = booksData.books as B[];
  const aud = new Map(lists.map((l) => [l.id, l.audience]));
  const on = (b: B, a: string) => b.l.filter((id) => aud.get(id) === a).length;
  const topKids = [...books].filter((b) => b.k !== false && on(b, "kids") > 0).sort((x, y) => on(y, "kids") - on(x, "kids")).slice(0, 6);
  const topAdults = [...books].filter((b) => b.k !== true && b.a && on(b, "adult") > 0).sort((x, y) => on(y, "adult") - on(x, "adult")).slice(0, 6);

  return (
    <>
      <section className="relative z-10">
        <div className="mx-auto max-w-5xl px-4 pb-4 pt-12 sm:pt-20">
          <h1 className="max-w-3xl text-[2.6rem] leading-[1.05] sm:text-6xl">
            Screen addiction is a powerful current.
          </h1>
          <p className="serif mt-4 max-w-2xl text-2xl leading-snug sm:text-3xl">
            Start a book club that swims against it, with a few people who want the same.{" "}
            <span className="whitespace-nowrap">Free forever.</span>
          </p>
          <div className="mt-8">
            <a href="#start" className="btn-primary">Start a club</a>
          </div>
        </div>
      </section>

      {/* The band overlaps the sections above and below; their text sits on top of it. */}
      <CurrentBand className="z-0 -mb-14 -mt-6 h-56 sm:-mb-20 sm:-mt-10 sm:h-72 lg:h-80" />

      <section className="relative z-10 mx-auto max-w-5xl px-4 pb-12 pt-4" aria-labelledby="why">
        <p className="eyebrow">Why it matters</p>
        <h2 id="why" className="mt-2 max-w-3xl text-3xl leading-tight sm:text-5xl">
          Reading is losing to the feed, and kids are losing the most.
        </h2>
        <p className="mt-4 max-w-2xl text-lg">
          In <a href={BOOK.url} className="italic text-ink underline">{BOOK.title}</a> ({BOOK.year}), Times columnist{" "}
          {BOOK.author} argues that the decline of reading is the biggest cultural shift of our time, and that the ways of
          thinking books build don&rsquo;t survive without readers.
        </p>

        <figure className="mt-10 border-l-4 border-salmon pl-5 sm:pl-8">
          <blockquote className="serif max-w-3xl text-2xl leading-snug sm:text-3xl">
            &ldquo;{LEAD_QUOTE.text}&rdquo;
          </blockquote>
          <figcaption className="mt-3 text-sm text-muted">
            {BOOK.author}
            <Ref k={LEAD_QUOTE.source} />
          </figcaption>
        </figure>

        <ul className="mt-12 grid gap-4 sm:grid-cols-3">
          {STATS.map((s) => (
            <li key={s.figure} className="card p-5">
              <p className="serif text-4xl leading-none whitespace-nowrap text-ink">{s.figure}</p>
              <p className="mt-3">
                {s.body}
                <Ref k={s.source} />
              </p>
            </li>
          ))}
        </ul>

        <div className="mt-12 grid gap-10 sm:grid-cols-2">
          <div>
            <h3 className="text-2xl">What the book argues</h3>
            <ul className="mt-4 space-y-3">
              {POINTS.map((p) => (
                <li key={p} className="flex gap-3">
                  <span className="mt-2.5 size-2 shrink-0 rounded-full bg-salmon" aria-hidden="true" />
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-6">
            {QUOTES.map((q) => (
              <figure key={q.text}>
                <blockquote className="serif text-xl leading-snug">&ldquo;{q.text}&rdquo;</blockquote>
                <figcaption className="mt-1 text-sm text-muted">
                  {BOOK.author}, <span className="italic">{BOOK.title}</span>
                  <Ref k={q.source} />
                </figcaption>
              </figure>
            ))}
          </div>
        </div>

        <p className="serif mt-12 max-w-3xl text-2xl leading-snug sm:text-3xl">
          A book club won&rsquo;t turn the tide alone. But it gives you one evening a month on the other side of it, a few
          friends who hold you to it, and kids who see what a reader looks like.
        </p>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-12">
        <p className="eyebrow">Our mission</p>
        <p className="serif mt-2 max-w-3xl text-2xl leading-snug sm:text-3xl">{SITE.mission}</p>
      </section>

      <section className="mx-auto max-w-5xl px-4" aria-labelledby="tools">
        <h2 id="tools" className="text-3xl sm:text-4xl">Free tools to start and run a club</h2>
        <p className="mt-2 max-w-2xl text-muted">
          No sign-up, no subscription, no ads. Use as much or as little as your club needs.
        </p>
        <ol className="mt-4">
          <Tool
            n={1}
            title="Book lists you can trust"
            lead="Turn trusted best-book lists on and off. Books rise by how many of your chosen lists agree, so the next pick is never a guess."
          >
            <div className="grid gap-8 sm:grid-cols-2">
              {[
                ["On the most lists for grown-ups", topAdults],
                ["On the most lists for kids", topKids],
              ].map(([label, bs]) => (
                <div key={label as string}>
                  <p className="label">{label as string}</p>
                  <ol className="mt-2 grid grid-cols-3 gap-3">
                    {(bs as B[]).map((b) => (
                      <li key={b.t} className="text-sm">
                        <Cover src={coverFromId(b.c) ?? coverFromIsbn(b.isbn)} title={b.t} author={b.a} className="w-full text-[10px]" />
                        <p className="mt-1 leading-tight font-semibold">{b.t}</p>
                        <p className="text-xs text-muted">On {b.l.length} lists</p>
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>
            <p className="mt-6 text-sm">
              <span className="font-semibold">{lists.length} lists so far:</span>{" "}
              <span className="text-muted">{lists.map((l) => l.name).join(" · ")}</span>
            </p>
            <Link href="/lists" className="btn-secondary mt-5">Choose your lists</Link>
          </Tool>

          <Tool
            n={2}
            title="A format that works"
            lead="Four steps to get going, and one simple way to run every night after that."
          >
            <div className="grid gap-8 sm:grid-cols-2">
              <div>
                <p className="label">Starting a club</p>
                <ol className="mt-3 space-y-4">
                  {STEPS.map((s, i) => (
                    <li key={s.title} className="flex gap-3">
                      <span className="serif w-6 shrink-0 text-2xl leading-none">{i + 1}</span>
                      <div>
                        <p className="font-semibold">{s.title}</p>
                        <p className="mt-0.5">{s.body}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
              <div className="card self-start p-5">
                <p className="label">How a night runs</p>
                <ol className="mt-3 list-decimal space-y-2 pl-5">
                  {FORMAT.map((f) => <li key={f}>{f}</li>)}
                </ol>
                <p className="mt-4 text-sm text-muted">
                  Clubs for kids are welcome too, always with a parent running the chapter.
                </p>
              </div>
            </div>
          </Tool>

          <Tool
            n={3}
            title="A page for your chapter"
            lead="One link for everything your club needs to know, so nobody has to dig through a group chat."
          >
            <div className="grid gap-8 sm:grid-cols-2">
              <ul className="space-y-2">
                {CHAPTER_PAGE.map((c) => (
                  <li key={c} className="flex gap-3">
                    <span className="mt-2.5 size-2 shrink-0 rounded-full bg-salmon" aria-hidden="true" />
                    <span>{c}</span>
                  </li>
                ))}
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
            title="A record of every meeting"
            lead="Two minutes on your phones before you leave. No names, ever."
          >
            <div className="grid gap-8 sm:grid-cols-2">
              <p>{RECORD_INTRO}</p>
              <div className="card self-start p-5">
                <p className="label">What the record keeps</p>
                <ul className="mt-3 space-y-2">
                  {RECORD_FIELDS.map((f) => (
                    <li key={f} className="flex gap-3">
                      <span className="mt-2.5 size-2 shrink-0 rounded-full bg-salmon" aria-hidden="true" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Tool>
        </ol>
      </section>

      <section id="start" className="scroll-mt-4 bg-card/60 py-12" aria-labelledby="start-h">
        <div className="mx-auto grid max-w-5xl gap-8 px-4 sm:grid-cols-[1fr_1.3fr]">
          <div>
            <h2 id="start-h" className="text-3xl sm:text-4xl">Start a club</h2>
            <p className="mt-3">
              Three people and a book is enough. Tell us you&rsquo;re starting one and we&rsquo;ll set up your chapter page
              and meeting record.
            </p>
            <p className="mt-3">
              Want in but not ready to host? Leave your zip code. When enough families near you want the same thing, we
              introduce you so you can start one together.
            </p>
          </div>
          <InterestForm defaultIntent="start" />
        </div>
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
