import Link from "next/link";
import type { Metadata } from "next";
import { shareMeta } from "@/lib/share";
import { SITE } from "@/lib/site";
import { Mark } from "@/components/Mark";
import { PageTitle } from "@/components/PageTitle";

export const metadata: Metadata = shareMeta({
  path: "/about",
  title: "About",
  description: SITE.mission,
});

export default function About() {
  return (
    <div className="page page-reading py-12">
      <Mark size={64} />
      <PageTitle title="About Read Upstream" className="mt-4">
        <p className="serif mt-6 text-heading leading-snug">{SITE.vision}</p>
      </PageTitle>

      <h2 className="text-heading">Our mission</h2>
      <p className="mt-2 text-lg">{SITE.mission}</p>

      <h2 className="mt-10 text-heading">Who runs it</h2>
      <p className="mt-2">
        Read Upstream is a free program of the {SITE.foundation}, supported by{" "}
        <a href="#supporters" className="link">{SITE.supporters[0].name}</a>.
      </p>

      <h2 id="supporters" className="mt-10 scroll-mt-6 text-heading">Supporters</h2>
      <ul className="mt-2 space-y-3">
        {SITE.supporters.map((s) => (
          <li key={s.name}>
            <a href={s.url} className="link">{s.name}</a>
            <span className="text-fg-muted"> &middot; {s.role}</span>
            <br />
            {s.blurb}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-fg-muted">
        Supporters get credit here, never a say in which books clubs read or how they run.
      </p>

      <h2 className="mt-10 text-heading">Open source</h2>
      <p className="mt-2">
        The whole site is open source: code under Apache-2.0, content under CC BY 4.0. Read it, copy it, or help improve it on{" "}
        <a href={SITE.repo} className="link">GitHub</a>. It is free forever, with no ads, no affiliate links, and nothing to sell.
      </p>

      <h2 className="mt-10 text-heading">Start a book club</h2>
      <p className="mt-2">
        All it takes is a place, a date, and a few people who want to read. Each book club names itself for its own community and sets its own book criteria.
      </p>
      <Link href="/start" className="btn-primary mt-4">Start a book club</Link>
    </div>
  );
}
