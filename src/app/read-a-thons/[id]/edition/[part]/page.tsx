import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { shareMeta } from "@/lib/share";
import { EDITIONS, editionFor, editionPath, getSession } from "@/lib/editions";
import { HARD, HARD_LABEL } from "@/lib/marathons";
import { PageTitle } from "@/components/PageTitle";
import { HardBadge } from "@/components/ReadingSchedule";
import { ProgressMap } from "@/components/edition/ProgressMap";
import { EditionSettings } from "@/components/edition/EditionSettings";
import { SessionText } from "@/components/edition/SessionText";

export function generateStaticParams() {
  return EDITIONS.flatMap((e) => e.sessions.map((s) => ({ id: e.readAThon, part: String(s.n) })));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: PageProps<"/read-a-thons/[id]/edition/[part]">): Promise<Metadata> {
  const { id, part } = await params;
  const e = editionFor(id);
  const s = e?.sessions.find((x) => String(x.n) === part);
  if (!e || !s) return {};
  return shareMeta({ path: editionPath(e, s.n), title: `${s.label}: ${e.title} read-a-thon edition`, description: s.storySoFar });
}

export default async function SessionPage({ params }: PageProps<"/read-a-thons/[id]/edition/[part]">) {
  const { id, part } = await params;
  const e = editionFor(id);
  const s = e && (await getSession(e.id, Number(part)));
  if (!e || !s) notFound();
  const prev = e.sessions.find((x) => x.n === s.n - 1);
  const next = e.sessions.find((x) => x.n === s.n + 1);

  return (
    <div id="edition" className="group/ed page py-10" data-words="on" data-names="on" data-tidbits="on" data-large="off">
      <PageTitle
        crumbs={[
          { label: "Read-a-thons", href: "/read-a-thons" },
          { label: e.title, href: `/read-a-thons/${e.readAThon}` },
          { label: "Kids' edition", href: editionPath(e) },
          { label: `Session ${s.n}` },
        ]}
        title={
          <>
            {s.label}
            {s.difficulty >= HARD && <HardBadge />}
          </>
        }
      >
        <p className="mt-2 text-sm text-fg-muted">
          Session {s.n} of {e.sessions.length} · about {s.minutes} min aloud · pass the book on every 3 minutes or so
          {s.difficulty >= HARD && <> · {HARD_LABEL.toLowerCase()}</>}
        </p>
      </PageTitle>

      <ProgressMap e={e} current={s.n} />

      <div className="mt-6">
        <EditionSettings />
      </div>

      <section aria-label="Before you start" className="mt-8 max-w-reading space-y-4">
        <div className="card p-5">
          <p className="eyebrow">The story so far</p>
          <p className="serif mt-2 text-subheading">{s.storySoFar}</p>
          {s.setup && <p className="mt-3 text-base text-fg-muted">{s.setup}</p>}
        </div>
        {s.names.length > 0 && (
          <details className="disclosure">
            <summary>Names in this session ({s.names.length})</summary>
            <dl className="grid grid-cols-1 gap-x-6 gap-y-1 text-base sm:grid-cols-2">
              {s.names.map((n) => (
                <div key={n.name} className="flex justify-between gap-3">
                  <dt className="font-semibold">{n.name}</dt>
                  <dd className="text-fg-muted">{n.say}</dd>
                </div>
              ))}
            </dl>
          </details>
        )}
        {s.glossary.length > 0 && (
          <details className="disclosure">
            <summary>Words in this session ({s.glossary.length})</summary>
            <dl className="space-y-2 text-base">
              {s.glossary.map((g) => (
                <div key={g.id}>
                  <dt className="inline font-semibold">{g.word}</dt>
                  {g.say && <span className="text-sm text-fg-muted"> ({g.say})</span>}
                  <dd className="inline">: {g.def}</dd>
                </div>
              ))}
            </dl>
          </details>
        )}
      </section>

      <div className="mt-10">
        <SessionText s={s} />
      </div>

      <section aria-labelledby="break-h" className="card mt-12 max-w-reading p-5">
        <h2 id="break-h" className="text-heading">Good place to stop</h2>
        <p className="mt-3 font-semibold">Question for the kids</p>
        <p className="serif mt-1 text-subheading">{s.question.q}</p>
        <details className="disclosure mt-3">
          <summary>Show an answer</summary>
          <p className="text-base">{s.question.a}</p>
        </details>
      </section>

      <nav aria-label="Other sessions" className="mt-8 flex max-w-reading flex-wrap justify-between gap-3 print:hidden">
        {prev ? <Link href={editionPath(e, prev.n)} className="btn-secondary">Back: {prev.label}</Link> : <span />}
        {next ? (
          <Link href={editionPath(e, next.n)} className="btn-primary">Next: {next.label}</Link>
        ) : (
          <Link href={editionPath(e)} className="btn-primary">You finished the book</Link>
        )}
      </nav>

      <p className="mt-10 max-w-reading text-sm text-fg-muted">{e.independent} <Link href={editionPath(e)} className="link">About this edition</Link></p>
    </div>
  );
}
