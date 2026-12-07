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
        Read Upstream is a program of the {SITE.foundation}. It started with a dads&rsquo; book club in Provo, Utah, in
        November 2026. It is for anyone: dads, moms, families, and kids&rsquo; clubs, always with a parent running the chapter.
        It is free forever, with no ads, no affiliate links, and nothing to sell.
      </p>

      <h2 className="mt-10 text-2xl">Open source</h2>
      <p className="mt-2">
        The whole site is open source: code under Apache-2.0, content under CC BY 4.0. Read it, copy it, or help improve it on{" "}
        <a href={SITE.repo} className="font-semibold underline">GitHub</a>.
      </p>

      <h2 className="mt-10 text-2xl">Start a chapter</h2>
      <p className="mt-2">
        All it takes is a place, a date, and a few people who want to read. Each chapter names itself for its own community and sets its own book criteria.
      </p>
      <Link href="/start" className="btn-primary mt-4">How to start a chapter</Link>
    </div>
  );
}
