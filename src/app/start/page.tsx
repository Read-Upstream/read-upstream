import Link from "next/link";
import type { Metadata } from "next";
import { InterestForm } from "@/components/InterestForm";

export const metadata: Metadata = {
  title: "Start a chapter",
  description: "Everything you need to start a book club that swims against the current. Free forever.",
};

const STEPS = [
  {
    title: "Find a place and a night",
    body: "A living room, a library room, an office after hours. Pick a regular night, about once a month, so nobody has to ask when the next one is.",
  },
  {
    title: "Set your book criteria",
    body: "A few plain rules make choosing easy. The Provo dads read books on Audible that run 5 to 18 hours, outside the feed, that tie back to fatherhood. Yours can be anything that fits your people.",
  },
  {
    title: "Choose the first book",
    body: "Use the book lists to find books that many trusted lists agree on. Give people three to four weeks to read it.",
  },
  {
    title: "Invite a few people",
    body: "Three is enough to start. Most clubs grow by each member bringing one friend.",
  },
];

const FORMAT = [
  "Each person in turn rates the book, 1 to 5 whole stars, and makes their own points while the others chime in.",
  "Go round until everyone is done.",
  "Together, pick the next book and date. No vote needed.",
  "Fill in the record on your phones before you leave. It takes about two minutes.",
];

export default function Start() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-4xl sm:text-5xl">Start a chapter</h1>
      <p className="mt-4 text-lg">
        A chapter is a book club that uses Read Upstream to choose books, run its nights and keep a record of what it read.
        It costs nothing and always will. Clubs for kids are welcome, with a parent always running the chapter.
      </p>

      <ol className="mt-10 space-y-6">
        {STEPS.map((s, i) => (
          <li key={s.title} className="flex gap-4">
            <span className="serif w-8 shrink-0 text-3xl leading-none text-ink">{i + 1}</span>
            <div>
              <h2 className="text-2xl">{s.title}</h2>
              <p className="mt-1">{s.body}</p>
            </div>
          </li>
        ))}
      </ol>

      <section className="card mt-12 p-6" aria-labelledby="night">
        <h2 id="night" className="text-2xl">How a night runs</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5">
          {FORMAT.map((f) => <li key={f}>{f}</li>)}
        </ol>
      </section>

      <section id="record" className="mt-12 scroll-mt-4" aria-labelledby="record-h">
        <h2 id="record-h" className="text-2xl">The meeting record</h2>
        <p className="mt-2">
          At the end of the night, everyone opens the same link on their phone. Each phone answers, anonymously, whether
          they finished the book and how many stars it gets. Together you add the two to five questions it raised, one line
          on who should read it, any books that came up, and the next book and date. It shows on your chapter page, tied to
          the chapter and never to anyone&rsquo;s name. The average rating appears once at least three people have finished.
        </p>
        <Link href="/c/provo-dads" className="mt-3 inline-block font-semibold underline">See the Provo chapter&rsquo;s page</Link>
      </section>

      <section className="mt-12" aria-labelledby="go">
        <h2 id="go" className="text-2xl">Tell us you&rsquo;re starting one</h2>
        <p className="mt-2 mb-4">
          We&rsquo;ll set up your chapter page and record, and point anyone near you who signs up your way.
        </p>
        <InterestForm defaultIntent="start" />
      </section>
    </div>
  );
}
