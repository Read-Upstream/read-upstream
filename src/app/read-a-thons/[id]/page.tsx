import { Breadcrumbs } from "@/components/Breadcrumbs";
import type { Metadata } from "next";
import { shareMeta } from "@/lib/share";
import { notFound } from "next/navigation";
import { HARD, MARATHONS, getMarathon, suggestUrl } from "@/lib/marathons";
import { Planner } from "./Planner";
import { MarathonIntro } from "./MarathonIntro";

export function generateStaticParams() {
  return MARATHONS.map((m) => ({ id: m.id }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: PageProps<"/read-a-thons/[id]">): Promise<Metadata> {
  const { id } = await params;
  const m = getMarathon(id);
  if (!m) return {};
  return shareMeta({
    path: `/read-a-thons/${m.id}`,
    title: `${m.title}: read-a-thon`,
    description: `Read ${m.title} aloud together, cover to cover. Chunks with done-by times, a pacing calculator and a printable wall chart. Free.`,
  });
}

export default async function MarathonPage({ params }: PageProps<"/read-a-thons/[id]">) {
  const { id } = await params;
  const m = getMarathon(id);
  if (!m) notFound();
  const hard = m.chunks.filter((c) => c.difficulty >= HARD);
  const notes = m.chunks.filter((c) => c.setup);

  return (
    <div className="page py-10">
      <Breadcrumbs items={[{ label: "Read-a-thons", href: "/read-a-thons" }, { label: m.title }]} className="mb-6" />
      <MarathonIntro m={m} />

      <div className="mt-10">
        <Planner m={m} />
      </div>

      <section className="mt-12 print:hidden" aria-labelledby="setup-h">
        <h2 id="setup-h" className="text-heading">Setup notes</h2>
        <p className="mt-1 max-w-2xl text-fg-muted">A minute from an adult before each of these. {hard.length} chunks are for strong readers.</p>
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {notes.map((c) => (
            <li key={c.n} className="py-4">
              <p className="serif text-subheading">
                {c.label}
                {c.difficulty >= HARD && <span className="ml-2 badge">Strong readers</span>}
              </p>
              <p className="mt-1 max-w-reading">{c.setup}</p>
            </li>
          ))}
        </ul>
      </section>

      <footer className="mt-12 max-w-reading border-t border-line pt-4 text-sm text-fg-muted print:hidden">
        <p>
          {m.edition} The chunks are open data (CC BY 4.0):{" "}
          <a href={`/read-a-thons/${m.id}.json`} className="link">download them</a> for your own tracker, or{" "}
          <a href={suggestUrl(m.title)} className="link">suggest a better split</a> on GitHub.
          {m.contributors.length > 0 && <> With thanks to {m.contributors.join(", ")}.</>}
        </p>
      </footer>
    </div>
  );
}
