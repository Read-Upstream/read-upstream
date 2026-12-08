import Link from "next/link";
import type { Metadata } from "next";
import { InterestForm } from "@/components/InterestForm";
import { STEPS, FORMAT, RECORD_INTRO } from "@/lib/content";

export const metadata: Metadata = {
  title: "Start a chapter",
  description: "Everything you need to start a book club that swims against the current. Free forever.",
};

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
        <p className="mt-2">{RECORD_INTRO}</p>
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
