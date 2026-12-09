import Link from "next/link";
import type { Metadata } from "next";
import { MARATHONS, STEADY_WPM, fmtHours, readingHours } from "@/lib/marathons";
import { CLOSES, PLAYBOOK } from "@/data/marathon-content";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Read-aloud marathons",
  description:
    "Read a whole book aloud together, cover to cover, in a day or a weekend. A free playbook, chunk plans with done-by times, a pacing calculator and role sheets.",
};

const SHELVES = [{ title: "Scripture", ids: MARATHONS.map((m) => m.id) }];

export default function MarathonsPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <p className="eyebrow">Read-aloud marathons</p>
      <h1 className="mt-2 max-w-3xl text-4xl sm:text-5xl">Read a whole book aloud, together, in one go</h1>
      <p className="mt-4 max-w-2xl text-lg">
        A group reads an entire book aloud, cover to cover, in one long day or a weekend lock-in. One voice at a time, everyone takes a
        turn, and nobody skips a page. It&rsquo;s hard, it&rsquo;s memorable, and it&rsquo;s finishable. Most people have never heard a
        whole book read through. After a marathon, they have.
      </p>
      <p className="mt-3 max-w-2xl text-muted">
        The <Link href="/lists" className="font-semibold text-ink underline">book lists</Link> help you choose what to read next. A
        marathon is how you read one thing all the way through, together. Families, youth groups, book clubs and Scout troops can all run one.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/marathons/invite" className="btn-primary">Plan one and invite people</Link>
        <a href="#playbook" className="btn-secondary">Read the playbook</a>
      </div>

      {SHELVES.map((s) => (
        <section key={s.title} className="mt-10" aria-labelledby={`shelf-${s.title}`}>
          <h2 id={`shelf-${s.title}`} className="text-3xl">{s.title}</h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-3">
            {s.ids.map((id) => {
              const m = MARATHONS.find((x) => x.id === id)!;
              return (
                <li key={id}>
                  <Link href={`/marathons/${m.id}`} className="card block h-full p-5 no-underline transition-colors hover:border-ink">
                    <p className="eyebrow">{m.tradition}</p>
                    <p className="serif mt-1 text-2xl leading-tight">{m.title}</p>
                    <p className="mt-2 text-sm text-muted">
                      {m.words.toLocaleString()} words · about {fmtHours(readingHours(m.words))} hours aloud ·{" "}
                      {m.presets.map((p) => p.name.toLowerCase()).join(" or ")}
                    </p>
                    <p className="mt-3 font-semibold underline underline-offset-4">Plan it</p>
                  </Link>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-sm text-muted">
            More to come, added by people who have run them: Genesis, Isaiah, the Doctrine and Covenants, the Quran, the Bhagavad Gita. Hours
            assume about {STEADY_WPM} words a minute; time your own group on any marathon page.
          </p>
        </section>
      ))}

      <section id="playbook" className="mt-14 scroll-mt-6" aria-labelledby="playbook-h">
        <h2 id="playbook-h" className="text-3xl sm:text-4xl">The playbook</h2>
        <p className="mt-2 max-w-2xl text-muted">What works, whatever the book. Print it, change it, make it yours.</p>
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {PLAYBOOK.map((g) => (
            <div key={g.title} className="card p-5">
              <h3 className="text-2xl">{g.title}</h3>
              <ul className="mt-3 list-disc space-y-2 pl-5">
                {g.rules.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-14" aria-labelledby="tools-h">
        <h2 id="tools-h" className="text-3xl">The free tools</h2>
        <ul className="mt-4 grid gap-4 sm:grid-cols-2">
          {[
            ["Done-by wall chart", "Every book comes cut into chunks sized for the text: slow for dense poetry, fast for battle stories. Each gets a done-by time you can print for the wall."],
            ["Pacing calculator", "Enter your start, end and breaks and the chart stretches or squeezes to fit. Behind on the day? Re-plan from the chunk you're on."],
            ["Invite and headcount", "Make an invite page with date options, place, overnight plans and chaperones. Families reply in a minute; you see who can come and pick the date."],
            ["Role sheet", "Type in your readers and how strong each one is. It hands out turns one voice at a time and gives the hard sections to your strongest readers. Names stay on your device."],
          ].map(([t, d]) => (
            <li key={t} className="card p-5">
              <p className="serif text-xl">{t}</p>
              <p className="mt-2 text-sm">{d}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="finish" className="mt-14 scroll-mt-6" aria-labelledby="finish-h">
        <h2 id="finish-h" className="text-3xl sm:text-4xl">Ways to finish</h2>
        <p className="mt-2 max-w-2xl text-muted">
          Save the last half hour for a proper close. Use one of these, or your own. Read Upstream is for families of any faith or none.
        </p>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {CLOSES.map((c) => (
            <div key={c.id} className="card p-5">
              <h3 className="text-xl">
                {c.name}
                {c.draft && <span className="ml-2 align-middle font-sans text-xs font-semibold text-muted">Draft, review welcome</span>}
              </h3>
              <ol className="mt-2 list-decimal space-y-1 pl-5">
                {c.steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            </div>
          ))}
        </div>
        <p className="mt-4 text-sm text-muted">
          Drafts have not yet been read by someone from that tradition.{" "}
          <a href={`${SITE.repo}/issues/new?title=${encodeURIComponent("Marathon: ways to finish")}`} className="underline">
            Suggest a correction
          </a>
          .
        </p>
      </section>

      <section className="mt-14 max-w-3xl" aria-labelledby="add-h">
        <h2 id="add-h" className="text-3xl">Add a book</h2>
        <p className="mt-2">
          Every marathon is a small open data file: the book cut into chunks of whole chapters, each with a difficulty and an optional
          setup note. If you&rsquo;ve run a marathon for a book that isn&rsquo;t here, or know a better split, share it on{" "}
          <a href={SITE.repo} className="font-semibold underline">GitHub</a>. Everything is free to copy under CC BY 4.0.
        </p>
      </section>
    </div>
  );
}
