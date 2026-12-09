import Link from "next/link";
import type { Metadata } from "next";
import { MARATHONS, fmtHours, readingHours, type Marathon } from "@/lib/marathons";
import { CLOSES, PLAYBOOK } from "@/data/marathon-content";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Read-aloud marathons",
  description:
    "Read a whole book aloud together in a day or a weekend. Free plans with done-by times, a pacing calculator, invites and role sheets.",
};

const SHELVES: Marathon["shelf"][] = ["Scripture", "Classics", "Kids today"];

const TOOLS = [
  ["Wall chart", "Every book cut into chunks, each with a done-by time to print."],
  ["Pacing", "Set your hours and breaks; the times stretch to fit. Behind? Re-plan from where you are."],
  ["Invites", "Date options, place, overnight and chaperones. Families reply; you get the headcount."],
  ["Role sheet", "Turns for every reader, with the hard parts going to the strongest."],
];

export default function MarathonsPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <p className="eyebrow">Read-aloud marathons</p>
      <h1 className="mt-2 max-w-3xl text-title">Read a whole book aloud, together</h1>
      <p className="mt-4 max-w-2xl text-lg">
        One book, cover to cover, in a day or a weekend. One voice at a time, and everyone reads. The{" "}
        <Link href="/lists" className="link">book lists</Link> help you choose; a marathon is how you read one together.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/marathons/invite" className="btn-primary">Plan one and invite people</Link>
        <a href="#playbook" className="btn-secondary">The playbook</a>
      </div>

      {SHELVES.map((shelf) => (
        <section key={shelf} className="mt-10" aria-labelledby={`shelf-${shelf}`}>
          <h2 id={`shelf-${shelf}`} className="text-headline">{shelf}</h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {MARATHONS.filter((m) => m.shelf === shelf).map((m) => (
              <li key={m.id}>
                <Link href={`/marathons/${m.id}`} className="card block h-full p-5 no-underline transition-colors hover:border-fg">
                  {m.shelf !== "Scripture" && <p className="eyebrow">{m.tradition}</p>}
                  <p className="serif mt-1 text-heading leading-tight">{m.title}</p>
                  <p className="mt-2 text-sm text-fg-muted">
                    {m.estimated ? "About " : ""}
                    {fmtHours(readingHours(m.words))} hours aloud · {m.presets.map((p, i) => (i ? p.name.toLowerCase() : p.name)).join(" or ")}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <section className="mt-14" aria-labelledby="tools-h">
        <h2 id="tools-h" className="text-headline">Free tools</h2>
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TOOLS.map(([t, d]) => (
            <li key={t} className="card p-5">
              <p className="serif text-subheading">{t}</p>
              <p className="mt-1 text-sm">{d}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="playbook" className="mt-14 scroll-mt-6" aria-labelledby="playbook-h">
        <h2 id="playbook-h" className="text-headline">The playbook</h2>
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {PLAYBOOK.map((g) => (
            <div key={g.title} className="card p-5">
              <h3 className="text-heading">{g.title}</h3>
              <ul className="mt-3 list-disc space-y-1.5 pl-5">
                {g.rules.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section id="finish" className="mt-14 scroll-mt-6" aria-labelledby="finish-h">
        <h2 id="finish-h" className="text-headline">Ways to finish</h2>
        <p className="mt-2 text-fg-muted">For families of any faith or none.</p>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {CLOSES.map((c) => (
            <div key={c.id} className="card p-5">
              <h3 className="text-subheading">
                {c.name}
                {c.draft && <span className="ml-2 align-middle font-sans text-xs font-semibold text-fg-muted">Draft</span>}
              </h3>
              <ol className="mt-2 list-decimal space-y-1 pl-5">
                {c.steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            </div>
          ))}
        </div>
        <p className="mt-4 text-sm text-fg-muted">
          Drafts await review by someone from that tradition.{" "}
          <a href={`${SITE.repo}/issues/new?title=${encodeURIComponent("Marathon: ways to finish")}`} className="underline">Suggest a fix</a>.
        </p>
      </section>

      <p className="mt-14 max-w-3xl">
        <strong>Add a book.</strong> Each marathon is a small open data file (CC BY 4.0). Ran one we don&rsquo;t have? Share it on{" "}
        <a href={SITE.repo} className="link">GitHub</a>.
      </p>
    </div>
  );
}
