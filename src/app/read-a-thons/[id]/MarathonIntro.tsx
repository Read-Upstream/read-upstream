import Link from "next/link";
import { STEADY_WPM, fmtHours, readingHours, type Marathon } from "@/lib/marathons";

/** The top of a read-a-thon's book page: title, what it is, the numbers and the two actions. Also step 1 of the demo on /read-a-thons. */
export function MarathonIntro({ m }: { m: Marathon }) {
  return (
    <div className="@container">
        <p className="eyebrow print:hidden">
          <Link href="/read-a-thons" className="hover:underline">Read-a-thons</Link>
          {m.shelf !== "Scripture" && <> · {m.tradition}</>}
        </p>
        <h1 className="mt-2 text-title print:hidden">{m.title}</h1>
        <p className="mt-3 max-w-2xl text-lg print:hidden">{m.about}</p>

        <dl className="mt-6 grid max-w-reading grid-cols-2 gap-3 @xl:grid-cols-4 print:hidden">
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
          <Link href="/read-a-thons#playbook" className="btn-secondary">Read the playbook</Link>
        </div>
    </div>
  );
}
