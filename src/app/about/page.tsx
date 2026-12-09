import Link from "next/link";
import type { Metadata } from "next";
import { SITE } from "@/lib/site";
import { Mark } from "@/components/Mark";

export const metadata: Metadata = { title: "About", description: SITE.mission };

export default function About() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <Mark size={64} />
      <h1 className="mt-4 text-4xl sm:text-5xl">About Read Upstream</h1>
      <p className="serif mt-6 text-2xl leading-snug">{SITE.vision}</p>

      <h2 className="mt-10 text-2xl">Our mission</h2>
      <p className="mt-2 text-lg">{SITE.mission}</p>

      <h2 className="mt-10 text-2xl">Who runs it</h2>
      <p className="mt-2">
        Read Upstream is a free program of the {SITE.foundation}, founded by{" "}
        <a href="#founder" className="font-semibold underline">{SITE.founder.name}</a>. It started with a dads&rsquo; book club
        in Provo, Utah, in November 2026. It is for anyone: dads, moms, families, and kids&rsquo; clubs, always with a parent
        running the club. It is free forever, with no ads, no affiliate links, and nothing to sell.
      </p>

      <h2 id="founder" className="mt-10 scroll-mt-6 text-2xl">A note from the founder</h2>
      <div className="mt-2 space-y-4">
        <p>
          I&rsquo;ve been in a book club since June 2018, when I joined Man Book Club in Bentonville, Arkansas. Some of the best
          conversations of my adult life have happened around a book none of us would have finished alone. This fall I
          started a dads&rsquo; club in Provo to keep that going.
        </p>
        <p>
          I&rsquo;m also a dad of four, and I can feel the feed pulling at my kids, and at me. I don&rsquo;t think the answer
          is a lecture. I think it&rsquo;s a better habit, kept with a few people you trust: put the phone down, pick up a
          book, and talk about it.
        </p>
        <p>
          So I built the tools I wished we&rsquo;d had: good lists, a simple format, and a record of what you&rsquo;ve read
          together. It&rsquo;s free and open source so any parent can start a club, for themselves or for their kids, and so
          it can outlast me.
        </p>
        <p className="serif text-lg">
          {SITE.founder.name}, {SITE.founder.title}
        </p>
      </div>

      <h2 id="supporters" className="mt-10 scroll-mt-6 text-2xl">Supporters</h2>
      <ul className="mt-2 space-y-3">
        {SITE.supporters.map((s) => (
          <li key={s.name}>
            <a href={s.url} className="font-semibold underline">{s.name}</a>
            <span className="text-muted"> &middot; {s.role}</span>
            <br />
            {s.blurb}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-muted">
        Supporters get credit here, never a say in which books clubs read or how they run.
      </p>

      <h2 className="mt-10 text-2xl">Open source</h2>
      <p className="mt-2">
        The whole site is open source: code under Apache-2.0, content under CC BY 4.0. Read it, copy it, or help improve it on{" "}
        <a href={SITE.repo} className="font-semibold underline">GitHub</a>.
      </p>

      <h2 className="mt-10 text-2xl">Start a book club</h2>
      <p className="mt-2">
        All it takes is a place, a date, and a few people who want to read. Each book club names itself for its own community and sets its own book criteria.
      </p>
      <Link href="/start" className="btn-primary mt-4">Start a book club</Link>
    </div>
  );
}
