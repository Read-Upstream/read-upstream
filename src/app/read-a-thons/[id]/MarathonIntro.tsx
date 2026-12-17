import Link from "next/link";
import { STEADY_WPM, fmtHours, readingHours, type Marathon } from "@/lib/marathons";
import { PageTitle } from "@/components/PageTitle";
import { editionFor, editionPath } from "@/lib/editions";

/** The top of a read-a-thon's book page: title, what it is, the numbers and the two actions. Also step 1 of the demo on /read-a-thons. */
export function MarathonIntro({ m }: { m: Marathon }) {
  const edition = editionFor(m.id);
  return (
    <div className="@container">
        <PageTitle crumbs={[{ label: "Read-a-thons", href: "/read-a-thons" }, { label: m.title }]} title={m.title} className="print:hidden">
          {m.shelf !== "Scripture" && <p className="mt-1 text-base text-fg-muted">{m.tradition}</p>}
          <p className="mt-3 max-w-2xl text-base">{m.about}</p>
        </PageTitle>

        <dl className="grid max-w-reading grid-cols-2 gap-3 @xl:grid-cols-4 print:hidden">
          {[
            [m.words.toLocaleString(), "words"],
            [String(m.chapters), "chapters"],
            [String(m.chunks.length), "chunks"],
            [`${m.estimated ? "~" : ""}${fmtHours(readingHours(m.words))} h`, `aloud at ${STEADY_WPM} words a minute`],
          ].map(([v, k]) => (
            <div key={k} className="card p-3">
              <dt className="sr-only">{k}</dt>
              <dd>
                <span className="serif block text-heading">{v}</span>
                <span className="text-sm text-fg-muted">{k}</span>
              </dd>
            </div>
          ))}
        </dl>

        <div className="mt-6 flex flex-wrap gap-3 print:hidden">
          <Link href={`/read-a-thons/invite?book=${m.id}`} className="btn-primary">Invite people</Link>
          {edition && <Link href={editionPath(edition)} className="btn-secondary">Read the kids&rsquo; edition</Link>}
          <Link href="/read-a-thons#playbook" className="btn-secondary">Read the playbook</Link>
        </div>
    </div>
  );
}
