import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getEvent } from "@/lib/marathon-events";
import { getMarathon, fmtHours, readingHours, fmtTime, parseTime } from "@/lib/marathons";
import { dateLabel, fmtDate } from "@/lib/marathon-event-types";
import { Mark } from "@/components/Mark";
import { ReplyForm } from "./ReplyForm";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/marathons/e/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const ev = await getEvent(slug);
  const m = ev && getMarathon(ev.details.marathonId);
  if (!ev || !m) return { title: "Marathon invite" };
  return {
    title: `${ev.details.group}: ${m.title} read-aloud marathon`,
    description: `You're invited to read ${m.title} aloud together, cover to cover. Say which dates work and who's coming.`,
    robots: { index: false, follow: true },
  };
}

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-rule py-4">
      <dt className="eyebrow">{label}</dt>
      <dd className="mt-1 whitespace-pre-line">{children}</dd>
    </div>
  );
}

export default async function EventPage({ params }: PageProps<"/marathons/e/[slug]">) {
  const { slug } = await params;
  const ev = await getEvent(slug);
  const m = ev && getMarathon(ev.details.marathonId);
  if (!ev || !m) notFound();
  const d = ev.details;
  const two = d.days.length > 1;
  const hours = Math.round(
    d.days.reduce((a, day) => {
      let e = parseTime(day.end);
      const s = parseTime(day.start);
      if (e <= s) e += 1440;
      return a + (e - s) / 60;
    }, 0),
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="card overflow-hidden">
        <div className="bg-ink px-6 py-8 text-paper">
          <p className="font-sans text-xs font-semibold tracking-[0.14em] text-paper/80 uppercase">You&rsquo;re invited · {d.group}</p>
          <h1 className="mt-2 text-4xl text-paper sm:text-5xl">{m.title}, read aloud, cover to cover</h1>
          {d.audience && <p className="mt-3 text-lg text-paper/90">{d.audience}</p>}
        </div>
        <div className="px-6 py-6">
          {ev.finalDate ? (
            <div>
              <p className="eyebrow">It&rsquo;s on</p>
              <p className="serif mt-1 text-3xl leading-tight">{dateLabel(ev.finalDate, d.days.length)}</p>
            </div>
          ) : (
            <div>
              <p className="eyebrow">Help pick the date</p>
              <ul className="mt-2 space-y-1">
                {d.dates.map((x) => (
                  <li key={x} className="serif text-2xl leading-tight">{dateLabel(x, d.days.length)}</li>
                ))}
              </ul>
              {d.replyBy && <p className="mt-3 font-semibold">Please reply by {fmtDate(d.replyBy)}.</p>}
            </div>
          )}
          <p className="mt-4 text-muted">
            {m.words.toLocaleString()} words, one voice at a time, everyone takes a turn. About {hours} hours together
            {two ? " over two days" : ""}, with meals and breaks. Organized by {d.host}.
          </p>
          <a href="#reply" className="btn-primary mt-5">{ev.finalDate ? "Say you're coming" : "Reply"}</a>
        </div>
      </div>

      {d.note && (
        <blockquote className="serif mt-8 border-l-4 border-salmon pl-4 text-xl leading-snug whitespace-pre-line">
          {d.note}
          <footer className="mt-2 font-sans text-sm text-muted not-italic">{d.host}</footer>
        </blockquote>
      )}

      <dl className="mt-8">
        <Item label="When">
          {d.days.map((day, i) => (
            <span key={i} className="block">
              {two ? `${day.label}: ` : ""}
              {fmtTime(parseTime(day.start))} to {fmtTime(parseTime(day.end))}
            </span>
          ))}
        </Item>
        <Item label="Where">
          {[d.placeName, ev.address, d.town].filter(Boolean).join("\n")}
          {!ev.address && !ev.finalDate && <span className="block text-sm text-muted">The address comes with the final date.</span>}
        </Item>
        {d.overnight && <Item label="Overnight">{d.sleeping || "Chaperoned sleepover at the venue."}</Item>}
        {d.chaperones.length > 0 && <Item label="Chaperones">{d.chaperones.join("\n")}</Item>}
        {d.food && <Item label="Food">{d.food}</Item>}
        {d.cost && <Item label="Cost">{d.cost}</Item>}
        {d.bring && <Item label="What to bring">{d.bring}</Item>}
        {d.rules && <Item label="House rules">{d.rules}</Item>}
        {d.formsUrl && (
          <Item label="Forms">
            <a href={d.formsUrl} className="font-semibold underline" rel="noopener noreferrer">Permission and medical form</a> (from {d.group})
          </Item>
        )}
        <Item label="The plan">
          {m.chunks.length} chunks, each with a done-by time, starting with {m.chunks[0].label} and finishing with {m.chunks[m.chunks.length - 1].label}.{" "}
          <Link href={`/marathons/${m.id}`} className="font-semibold underline">See the reading plan</Link>
        </Item>
      </dl>

      <section id="reply" className="card mt-10 scroll-mt-6 p-5 sm:p-6" aria-labelledby="reply-h">
        <h2 id="reply-h" className="text-3xl">Reply</h2>
        <p className="mt-1 text-muted">Takes a minute. Only {d.host} sees your contact details.</p>
        <div className="mt-5">
          <ReplyForm slug={ev.slug} dates={ev.finalDate ? [ev.finalDate] : d.dates} days={d.days.length} final={Boolean(ev.finalDate)} host={d.host} />
        </div>
      </section>

      <section className="mt-10 grid gap-5 sm:grid-cols-[auto_1fr] sm:items-start" aria-labelledby="own-h">
        <Mark size={48} />
        <div>
          <h2 id="own-h" className="text-2xl">What&rsquo;s a read-aloud marathon?</h2>
          <p className="mt-2">
            A group reads a whole book aloud in one go: no skipping, one voice at a time, and everyone reads some of it. Most people have
            never heard a whole book read through. {m.title} takes about {fmtHours(readingHours(m.words))} hours of reading.
          </p>
          <p className="mt-4 font-semibold">Run your own, free:</p>
          <div className="mt-2 flex flex-wrap gap-3">
            <Link href={`/marathons/invite?book=${m.id}`} className="btn-secondary">Plan a marathon</Link>
            <Link href="/start" className="btn-secondary">Start a book club</Link>
          </div>
          <p className="mt-3 text-sm text-muted">
            Made with <Link href="/" className="underline">Read Upstream</Link>: free tools for book clubs and read-aloud marathons. No ads, nothing to sell.
          </p>
        </div>
      </section>
    </div>
  );
}
