import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HARD, MARATHONS, STEADY_WPM, fmtHours, getMarathon, readingHours, suggestUrl } from "@/lib/marathons";
import { Planner } from "./Planner";

export function generateStaticParams() {
  return MARATHONS.map((m) => ({ id: m.id }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: PageProps<"/marathons/[id]">): Promise<Metadata> {
  const { id } = await params;
  const m = getMarathon(id);
  if (!m) return {};
  return {
    title: `${m.title}: read-aloud marathon`,
    description: `Read ${m.title} aloud together, cover to cover. Chunks with done-by times, a pacing calculator, a printable wall chart and a role sheet. Free.`,
  };
}

export default async function MarathonPage({ params }: PageProps<"/marathons/[id]">) {
  const { id } = await params;
  const m = getMarathon(id);
  if (!m) notFound();
  const hard = m.chunks.filter((c) => c.difficulty >= HARD);
  const notes = m.chunks.filter((c) => c.setup);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <p className="eyebrow print:hidden">
        <Link href="/marathons" className="hover:underline">Read-aloud marathons</Link> · {m.tradition}
      </p>
      <h1 className="mt-2 text-4xl sm:text-5xl print:hidden">{m.title}</h1>
      <p className="mt-3 max-w-2xl text-lg print:hidden">{m.about}</p>

      <dl className="mt-6 grid max-w-3xl grid-cols-2 gap-3 sm:grid-cols-4 print:hidden">
        {[
          [m.words.toLocaleString(), "words"],
          [String(m.chapters), "chapters"],
          [String(m.chunks.length), "chunks"],
          [`${fmtHours(readingHours(m.words))} h`, `of reading at ${STEADY_WPM} words a minute`],
        ].map(([v, k]) => (
          <div key={k} className="card p-3">
            <dt className="sr-only">{k}</dt>
            <dd>
              <span className="serif block text-2xl">{v}</span>
              <span className="text-sm text-muted">{k}</span>
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-6 flex flex-wrap gap-3 print:hidden">
        <Link href={`/marathons/invite?book=${m.id}`} className="btn-primary">Invite people</Link>
        <Link href={`/marathons/${m.id}/roles`} className="btn-secondary">Make a role sheet</Link>
        <Link href="/marathons#playbook" className="btn-secondary">Read the playbook</Link>
      </div>

      <div className="mt-10">
        <Planner m={m} />
      </div>

      <section className="mt-12 print:hidden" aria-labelledby="setup-h">
        <h2 id="setup-h" className="text-2xl">Setup notes for the hard sections</h2>
        <p className="mt-1 max-w-2xl text-muted">
          Before each of these, an adult takes a minute or less to say who is speaking and what to listen for. The{" "}
          {hard.length} chunks marked &ldquo;Strong readers&rdquo; go to your strongest readers on the role sheet.
        </p>
        <ul className="mt-4 divide-y divide-rule border-y border-rule">
          {notes.map((c) => (
            <li key={c.n} className="py-4">
              <p className="serif text-xl">
                {c.label}
                {c.difficulty >= HARD && <span className="ml-2 rounded bg-salmon/30 px-1.5 py-0.5 font-sans text-xs font-semibold">Strong readers</span>}
              </p>
              <p className="mt-1 max-w-3xl">{c.setup}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12 max-w-3xl print:hidden" aria-labelledby="finish-h">
        <h2 id="finish-h" className="text-2xl">Finishing together</h2>
        <p className="mt-2">
          <strong>{m.finish.passage}.</strong> {m.finish.note}
        </p>
        <p className="mt-2">
          <Link href="/marathons#finish" className="font-semibold underline">More ways to finish</Link>, for different traditions and for none.
        </p>
      </section>

      <section className="mt-12 max-w-3xl print:hidden" aria-labelledby="data-h">
        <h2 id="data-h" className="text-2xl">Improve this split</h2>
        <p className="mt-2">
          The chunks are open data that anyone can copy or improve (CC BY 4.0). {m.edition}
        </p>
        <ul className="mt-3 list-disc space-y-1 pl-5">
          <li>
            <a href={suggestUrl(m.title)} className="font-semibold underline">Suggest a better split</a> (on GitHub)
          </li>
          <li>
            <a href={`/marathons/${m.id}.json`} className="font-semibold underline">Download the data</a> for your own tracker or app
          </li>
        </ul>
        {m.contributors.length > 0 && <p className="mt-3 text-sm text-muted">With thanks to {m.contributors.join(", ")}.</p>}
      </section>
    </div>
  );
}
