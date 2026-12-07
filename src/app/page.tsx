import Link from "next/link";
import { Current } from "@/components/Mark";
import { Cover } from "@/components/Cover";
import { InterestForm } from "@/components/InterestForm";
import { MeetingHeader } from "@/components/MeetingCard";
import { getChapters } from "@/lib/db";
import { todayISO } from "@/lib/dates";
import { coverFromId, coverFromIsbn } from "@/lib/covers";
import { SITE } from "@/lib/site";
import booksData from "@/data/books.json";

export const dynamic = "force-dynamic";

type B = { t: string; a: string; c?: number; isbn?: string; l: string[] };

const STRIP = [
  "The Lion, the Witch and the Wardrobe",
  "To Kill A Mockingbird",
  "1984",
  "Charlotte\u2019s Web",
  "The Hobbit",
  "Crime and Punishment",
  "Where the Wild Things Are",
  "Don Quixote",
  "The Anxious Generation",
];

const TOOLS = [
  {
    title: "Book lists you can trust",
    body: "Turn trusted best-book lists on and off. Books rise by how many of your chosen lists agree, so the next pick is never a guess.",
    href: "/lists",
    cta: "Browse the lists",
  },
  {
    title: "A format that works",
    body: "Each person rates the book, one to five stars, and makes their points while others chime in. Go round until everyone's done. Pick the next book together.",
    href: "/start",
    cta: "See how a night runs",
  },
  {
    title: "A page for your chapter",
    body: "Where you meet, what you're reading next, your book criteria, and everything you've read together, all at one link.",
    href: "/c/provo-dads",
    cta: "See a chapter page",
  },
  {
    title: "A record of every meeting",
    body: "Two minutes on your phones before you leave: the rating, the questions it raised, who should read it, and the next book. No names, ever.",
    href: "/start#record",
    cta: "How the record works",
  },
];

export default async function Home() {
  const chapters = await getChapters().catch(() => []);
  const today = todayISO();
  const all = booksData.books as B[];
  const strip = STRIP.map((t) => all.find((b) => b.t.toLowerCase() === t.toLowerCase())).filter(Boolean) as B[];

  return (
    <>
      <section className="relative overflow-hidden">
        <div className="mx-auto max-w-5xl px-4 pb-10 pt-12 sm:pt-20">
          <h1 className="max-w-3xl text-[2.6rem] leading-[1.05] sm:text-6xl">
            Screen addiction is a powerful current.
          </h1>
          <p className="serif mt-4 max-w-2xl text-2xl leading-snug sm:text-3xl">
            Start a book club that swims against it. <span className="whitespace-nowrap">Free forever.</span>
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/start" className="btn-primary">Start a club</Link>
            <a href="#near-me" className="btn-secondary">Find a club near me</a>
          </div>
        </div>
        <Current className="h-28 w-full sm:h-36" />
      </section>

      <section className="mx-auto max-w-5xl px-4 py-12">
        <p className="eyebrow">Our mission</p>
        <p className="serif mt-2 max-w-3xl text-2xl leading-snug sm:text-3xl">{SITE.mission}</p>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-4" aria-labelledby="tools">
        <h2 id="tools" className="text-3xl">Free tools to start and run a club</h2>
        <p className="mt-2 max-w-2xl text-muted">
          No sign-up, no subscription, no ads. Use as much or as little as your club needs.
        </p>
        <ol className="mt-6 grid gap-4 sm:grid-cols-2">
          {TOOLS.map((t, i) => (
            <li key={t.title} className="card flex flex-col p-5">
              <span className="serif text-3xl text-salmon-deep" aria-hidden="true">{i + 1}</span>
              <h3 className="mt-1 text-xl">{t.title}</h3>
              <p className="mt-2 flex-1">{t.body}</p>
              <Link href={t.href} className="mt-4 font-semibold text-ink underline">
                {t.cta}
              </Link>
            </li>
          ))}
        </ol>
        <div className="mt-6 flex gap-2 overflow-x-auto pb-2" aria-hidden="true">
          {strip.map((b) => (
            <Cover key={b.t} src={coverFromId(b.c) ?? coverFromIsbn(b.isbn)} title={b.t} author={b.a} className="w-20 text-[10px]" />
          ))}
        </div>
      </section>

      {chapters.length > 0 && (
        <section className="mx-auto max-w-5xl px-4 py-12" aria-labelledby="chapters">
          <h2 id="chapters" className="text-3xl">Chapters</h2>
          <p className="mt-2 max-w-2xl text-muted">
            Each chapter names itself for its own community and sets its own book criteria.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {chapters.map((c) => {
              const next = c.meetings.find((m) => m.date >= today);
              return (
                <Link key={c.id} href={`/c/${c.slug}`} className="card block p-5 no-underline hover:border-ink">
                  <p className="eyebrow">First chapter</p>
                  <h3 className="mt-1 text-2xl">{c.name}</h3>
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
        </section>
      )}

      <section id="near-me" className="-mb-12 scroll-mt-4 bg-card/60 py-12" aria-labelledby="near-me-h">
        <div className="mx-auto grid max-w-5xl gap-8 px-4 sm:grid-cols-[1fr_1.3fr]">
          <div>
            <h2 id="near-me-h" className="text-3xl">No club near you yet?</h2>
            <p className="mt-3">
              Leave your zip code and email. We pool sign-ups by area, and once there are enough families near you
              who want the same thing, we introduce you so you can start one together.
            </p>
            <p className="mt-3">Clubs for kids are welcome too, always with a parent running the chapter.</p>
          </div>
          <InterestForm />
        </div>
      </section>
    </>
  );
}
