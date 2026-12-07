import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getChapter } from "@/lib/db";
import { todayISO } from "@/lib/dates";
import { MeetingHeader, MeetingRecord } from "@/components/MeetingCard";
import { RecordOpener } from "./RecordOpener";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/c/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const c = await getChapter(slug).catch(() => null);
  return c ? { title: c.name, description: `${c.name}: ${c.schedule ?? ""} at ${c.place ?? ""}.` } : {};
}

export default async function ChapterPage({ params }: PageProps<"/c/[slug]">) {
  const { slug } = await params;
  const c = await getChapter(slug);
  if (!c) notFound();

  const today = todayISO();
  const upcoming = c.meetings.filter((m) => m.date >= today);
  const next = upcoming[0];
  const later = upcoming.slice(1);
  const past = c.meetings.filter((m) => m.date < today).reverse();
  const tonight = next && next.date === today ? next : null;
  const recordable = tonight ?? past[0] ?? next;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <p className="eyebrow">Read Upstream chapter</p>
      <h1 className="mt-1 text-4xl leading-tight sm:text-5xl">{c.name}</h1>
      <p className="mt-2 text-lg">{c.place}</p>
      <p className="text-muted">{c.schedule}</p>

      {next && (
        <section className="card mt-8 p-5" aria-labelledby="next">
          <h2 id="next" className="mb-4 text-sm font-semibold">
            {tonight ? "Tonight" : "Next meeting"}
          </h2>
          <MeetingHeader m={next} time={c.meeting_time} big />
          {tonight && (tonight.results.members_rated > 0 || tonight.notes) ? (
            <div className="mt-5 border-t border-rule pt-4">
              <MeetingRecord m={tonight} />
            </div>
          ) : null}
          {later.length > 0 && (
            <p className="mt-4 border-t border-rule pt-3 text-sm text-muted">
              Then:{" "}
              {later
                .map((m) => `No. ${m.number}, ${m.book_title ?? "book to be chosen"}`)
                .join(" · ")}
            </p>
          )}
        </section>
      )}

      {recordable && <RecordOpener slug={c.slug} number={recordable.number} label={tonight ? "Fill in tonight’s record" : `Fill in the record for No. ${recordable.number}`} />}

      <div className="mt-10 grid gap-8 sm:grid-cols-2">
        <section aria-labelledby="criteria">
          <h2 id="criteria" className="text-2xl">How we choose books</h2>
          <ul className="mt-3 space-y-2">
            {c.criteria.map((x) => (
              <li key={x} className="flex gap-2">
                <span aria-hidden="true" className="mt-2.5 h-0.5 w-3 shrink-0 bg-salmon" />
                <span>{x}</span>
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="format">
          <h2 id="format" className="text-2xl">How a night runs</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5">
            {c.format.map((x) => <li key={x}>{x}</li>)}
          </ol>
        </section>
      </div>

      <section className="mt-12" aria-labelledby="past">
        <h2 id="past" className="text-2xl">What we&rsquo;ve read</h2>
        {past.length === 0 && <p className="mt-3 text-muted">Our first meeting is coming up.</p>}
        <ol className="mt-4 space-y-4">
          {past.map((m) => (
            <li key={m.id} className="card p-5">
              <MeetingHeader m={m} />
              <div className="mt-4 border-t border-rule pt-4">
                <MeetingRecord m={m} />
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
