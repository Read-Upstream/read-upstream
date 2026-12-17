import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { shareMeta } from "@/lib/share";
import { EDITIONS, editionFor, editionPath } from "@/lib/editions";
import { PageTitle } from "@/components/PageTitle";
import { ProgressMap } from "@/components/edition/ProgressMap";
import { HARD, HARD_LABEL } from "@/lib/marathons";
import { HardBadge } from "@/components/ReadingSchedule";

export function generateStaticParams() {
  return EDITIONS.map((e) => ({ id: e.readAThon }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: PageProps<"/read-a-thons/[id]/edition">): Promise<Metadata> {
  const { id } = await params;
  const e = editionFor(id);
  if (!e) return {};
  return shareMeta({ path: editionPath(e), title: `${e.title}: ${e.subtitle}`, description: e.about });
}

export default async function EditionPage({ params }: PageProps<"/read-a-thons/[id]/edition">) {
  const { id } = await params;
  const e = editionFor(id);
  if (!e) notFound();
  const hours = Math.round(e.sessions.reduce((a, s) => a + s.minutes, 0) / 6) / 10;

  return (
    <div className="page py-10">
      <PageTitle
        crumbs={[{ label: "Read-a-thons", href: "/read-a-thons" }, { label: e.title, href: `/read-a-thons/${e.readAThon}` }, { label: "Kids' edition" }]}
        title={`${e.title}: read-a-thon edition`}
        lead={e.about}
        action={<Link href={editionPath(e, 1)} className="btn-secondary">Start reading</Link>}
      >
        <p className="mt-2 text-sm text-fg-muted">
          {e.sessions.length} sessions · {e.words.toLocaleString()} words · about {hours} hours aloud · {e.glossarySize} words explained · {e.tidbits} tidbits
        </p>
      </PageTitle>

      <ProgressMap e={e} />

      <section className="mt-12" aria-labelledby="sessions-h">
        <h2 id="sessions-h" className="text-heading">Sessions</h2>
        <p className="mt-1 max-w-2xl text-fg-muted">The same sessions as the read-a-thon schedule. Each one opens with the story so far and ends with a question for the kids.</p>
        <ol className="mt-4 max-w-reading space-y-3">
          {e.sessions.map((s) => (
            <li key={s.n}>
              <Link href={editionPath(e, s.n)} className="card-link p-4">
                <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span className="serif text-subheading">
                    {s.n}. {s.label}
                    {s.difficulty >= HARD && <HardBadge />}
                  </span>
                  <span className="text-sm text-fg-muted">about {s.minutes} min</span>
                </span>
                <span className="mt-1 block text-sm text-fg-muted">{s.storySoFar}</span>
              </Link>
            </li>
          ))}
        </ol>
        <p className="mt-3 text-sm text-fg-muted">{HARD_LABEL}: dense or poetic passages. Give them to your most confident readers.</p>
      </section>

      <section className="mt-12 max-w-reading" aria-labelledby="old-h">
        <h2 id="old-h" className="text-heading">How the old words work</h2>
        <p className="mt-1 text-fg-muted">Read this to the kids before you start. Harder words are explained in the text: tap a word with a dotted line.</p>
        <dl className="mt-4 space-y-3">
          {e.oldWords.map(([k, v]) => (
            <div key={k}>
              <dt className="font-semibold">{k}</dt>
              <dd className="text-base">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-sm text-fg-muted">{e.names}</p>
      </section>

      {e.titlePage && (
        <section className="mt-12 max-w-reading" aria-labelledby="front-h">
          <h2 id="front-h" className="text-heading">From the front of the book</h2>
          <p className="serif mt-4 text-subheading">{e.titlePage.subtitle}</p>
          {e.titlePage.text.map((t, i) => (
            <p key={i} className="serif mt-3">{t}</p>
          ))}
          {e.witnesses.map((w) => (
            <div key={w.title} className="mt-6">
              <h3 className="font-semibold">{w.title}</h3>
              <p className="serif mt-2">{w.text}</p>
            </div>
          ))}
        </section>
      )}

      <footer className="mt-12 max-w-reading space-y-2 pt-4 text-sm text-fg-muted">
        <p>{e.textNote}</p>
        <p>{e.independent}</p>
        <p>
          {e.credits} Source text: <a href={e.textSource} className="link">{e.textSource.replace("https://", "")}</a>.
        </p>
      </footer>
    </div>
  );
}
