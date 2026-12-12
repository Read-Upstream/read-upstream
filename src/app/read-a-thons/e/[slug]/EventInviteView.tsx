import Link from "next/link";
import type { ReactNode } from "react";
import { fmtHours, readingHours, fmtTime, parseTime, readingPlan, type Marathon } from "@/lib/marathons";
import { PaceWarning, ReadingSchedule } from "@/components/ReadingSchedule";
import { daySpan, hasReadingTimes, readingMinutesOf, readingTimesText } from "@/lib/reading-times";
import { chaperonesStillNeeded, dateLabel, dayLabels, eventSpan, eventTitle, fmtDate, shortDateLabel, type PublicEvent } from "@/lib/marathon-event-types";
import { Mark } from "@/components/Mark";
import { Cover } from "@/components/Cover";
import { ReplyForm } from "./ReplyForm";
import { CopyShare } from "@/components/CopyShare";
import { SITE } from "@/lib/site";
import { WhosComing } from "./WhosComing";

/**
 * The invite page families see, with its data passed in. The route (page.tsx) loads the event and
 * renders this; /read-a-thons renders the same component with a sample event in a DemoPhone.
 */
function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="py-4">
      <dt className="font-semibold">{label}</dt>
      <dd className="mt-1 whitespace-pre-line">{children}</dd>
    </div>
  );
}

/** `cover`: the book's cover (marathonCover); null shows the typographic cover, so the invite always has one. */
export function EventInviteView({ ev, m, cover, top }: { ev: PublicEvent; m: Marathon; cover: string | null; top?: ReactNode }) {
  const d = ev.details;
  const two = d.days.length > 1;
  // An optional second night after the last reading day (Jordan, 12 Dec): the dates run one day longer.
  const second = Boolean(d.overnight && d.secondNight);
  const span = eventSpan({ days: d.days, secondNight: second });
  // Chaperone sign-up (Jordan, 11 Dec): on any overnight, or whenever the organizer says how many they need.
  const stillNeeded = chaperonesStillNeeded(d, ev.chaperoneSignups);
  const chaperoneSignup = d.overnight || Boolean(d.chaperonesNeeded);
  const moreLine = stillNeeded > 0 ? `We need ${stillNeeded} more chaperone${stillNeeded === 1 ? "" : "s"}.` : null;
  // The organizer's own hours, with meals and breaks at their times of day and one pace throughout.
  // Day 1, Day 2 until the date is picked; then the real days of the week (Jordan, 11 Dec).
  const labels = dayLabels(span, ev.finalDate);
  const days = d.days.map((day, i) => ({ ...day, label: labels[i] ?? day.label }));
  const plan = readingPlan(m, days);
  const paces = plan.days.map((x) => Math.round(x.wpm));
  // Each day fills its own hours, so the paces differ a little when whole chunks don't split evenly.
  const paceLine =
    new Set(paces).size <= 1
      ? `Read at about ${paces[0]} words a minute all the way through.`
      : `Read at about ${paces.map((p, i) => (i === 0 ? `${p} words a minute on ${labels[i]}` : `${p} on ${labels[i]}`)).join(" and ")}, so each day fills its hours.`;
  const hours = Math.round(d.days.reduce((a, day) => a + (daySpan(day).e - daySpan(day).s) / 60, 0));
  // Reading for part of the hours (Jordan, 12 Dec): say how much of the time is reading.
  const partReading = d.days.some(hasReadingTimes);
  const readingHrs = fmtHours(d.days.reduce((a, day) => a + readingMinutesOf(day), 0) / 60);

  return (
    <div className="@container page py-10">
      {top}
      <div className="card overflow-hidden">
        <div className="flex items-start gap-5 band px-6 py-8">
          <Cover src={cover} title={m.title} author={m.shelf === "Scripture" ? null : m.tradition} className="w-20 shrink-0 shadow-md ring-1 ring-on-band/30 @xl:w-28" />
          <div className="min-w-0">
            {/* The invite's own cover-and-title card, not a page title row; no eyebrow above it (Jordan, 11 Dec). */}
            <h1 className="text-heading text-on-band @xl:text-headline">{eventTitle(m.title)}{/* token-exempt: the invite card's title, beside its cover in the band */}</h1>
            <p className="mt-2 text-on-band/90">You&rsquo;re invited by {d.group}{d.audience ? <> · {d.audience}</> : null}</p>
          </div>
        </div>
        <div className="px-6 py-6">
          {ev.finalDate ? (
            <div>
              <p className="font-semibold">It&rsquo;s on</p>
              <p className="serif mt-1 text-heading">{dateLabel(ev.finalDate, span, d.monthOnly)}</p>
            </div>
          ) : (
            <div>
              <p className="font-semibold">Help pick the date</p>
              {/* Body size and the short form, so each option fits on one line on a phone (Jordan, 12 Dec). */}
              <ul className="list-fish mt-2 space-y-1">
                {d.dates.map((x) => (
                  <li key={x} className="whitespace-nowrap">{shortDateLabel(x, span, d.monthOnly)}</li>
                ))}
              </ul>
              {d.replyBy && <p className="mt-3 font-semibold">Please reply by {fmtDate(d.replyBy)}.</p>}
            </div>
          )}
          <p className="mt-4 text-fg-muted">
            {m.estimated ? "About " : ""}{m.words.toLocaleString()} words, one voice at a time, everyone takes a turn. About {hours} hours together
            {two ? ` over ${d.days.length === 2 ? "two" : d.days.length} days` : ""}
            {partReading ? `, ${readingHrs} of them reading` : ""}, with meals and breaks{second ? ", and an optional second night" : ""}. Organized by {d.host}.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <a href="#reply" className="btn-primary">RSVP for your family</a>
            {chaperoneSignup && <a href="#chaperone" className="btn-secondary">Sign up to chaperone</a>}
            {!d.sharingOff && (
              <CopyShare
                url={`${SITE.url}/read-a-thons/e/${ev.slug}`}
                shareLabel="Share invite"
                copyLabel="Copy invite link"
                secondary
              />
            )}
          </div>
        </div>
      </div>

      {ev.roster && <WhosComing roster={ev.roster} dates={ev.finalDate ? [ev.finalDate] : d.dates} finalDate={ev.finalDate} />}

      {d.note && (
        <blockquote className="mt-8 border-l-4 border-accent pl-4 whitespace-pre-line">
          {d.note}
          <footer className="mt-1 text-fg-muted">{d.host}</footer>
        </blockquote>
      )}

      <dl className="mt-8">
        <Item label="When">
          {days.map((day, i) => (
            <span key={i} className="block">
              {two ? `${day.label}: ` : ""}
              {fmtTime(parseTime(day.start), d.timeFormat)} to {fmtTime(parseTime(day.end), d.timeFormat)}
              {hasReadingTimes(day) && <> · {readingTimesText(day, d.timeFormat).replace(/^Reading/, "reading")}</>}
            </span>
          ))}
          {second && (
            <span className="block">
              Optional second night after {labels[d.days.length - 1]}. {labels[d.days.length]} morning: {d.morningAfter || "home after breakfast."}
            </span>
          )}
        </Item>
        <Item label="Where">
          {[d.placeName, ev.address, d.town].filter(Boolean).join("\n")}
          {!ev.address && !ev.finalDate && <span className="block text-fg-muted">The address comes with the final date.</span>}
        </Item>
        {d.overnight && (
          <Item label={second ? "Overnight (two nights)" : "Overnight"}>
            {d.sleeping || "Chaperoned sleepover at the venue."}
            {second && (
              <span className="block">
                The second night, after {labels[d.days.length - 1]}, is optional. Say on your RSVP whether your kids are staying.
              </span>
            )}
          </Item>
        )}
        {(d.chaperones.length > 0 || chaperoneSignup) && (
          <Item label="Chaperones">
            {d.chaperones.join("\n")}
            {moreLine && <span className="block">{moreLine}</span>}
          </Item>
        )}
        {d.food && <Item label="Food">{d.food}</Item>}
        {d.cost && <Item label="Cost">{d.cost}</Item>}
        {d.bring && <Item label="What to bring">{d.bring}</Item>}
        {d.rules && <Item label="House rules">{d.rules}</Item>}
        {d.formsUrl && (
          <Item label="Forms">
            <a href={d.formsUrl} className="link" rel="noopener noreferrer">Permission and medical form</a> (from {d.group})
          </Item>
        )}
      </dl>

      <section className="mt-8" aria-labelledby="schedule-h">
        <h2 id="schedule-h" className="scroll-mt-6 text-heading">Reading schedule</h2>
        <p className="mt-1 text-fg-muted">
          Each part has a time to be done by. {paceLine}
          {two && <> Overnight {plan.cuts.length > 1 ? "stops" : "stop"} after {plan.cuts.map((c) => m.chunks[c - 1].label).join(" and ")}.</>}
          {second && <> The reading ends on {labels[d.days.length - 1]}; the second night after it is optional.</>}
        </p>
        <div className="mt-4">
          <PaceWarning wpm={plan.wpm} className="mb-4" />
          <ReadingSchedule days={plan.days} tf={d.timeFormat ?? "12h"} headingLevel="h3" />
        </div>
      </section>

      {/* Two forms, told apart at a glance (Jordan, 12 Dec): the family RSVP first, with a dark header; the chaperone
          sign-up after it, with a rust one. Each says who it's for and points to the other. */}
      <section id="reply" className="card mt-10 scroll-mt-6 overflow-hidden" aria-labelledby="reply-h">
        <div className="band px-5 py-4 @xl:px-6">
          <h2 id="reply-h" className="text-heading text-on-band">RSVP for your family</h2>
          <p className="mt-1 text-on-band/90">For parents and guardians: tell {d.host} and the chaperones which kids are coming.</p>
        </div>
        <div className="p-5 @xl:p-6">
          <p className="text-fg-muted">
            Takes a minute. Only {d.host} sees your contact details; your first name, your kids&rsquo; first names and your dates show under Who&rsquo;s coming.
            {chaperoneSignup && <> Volunteering to supervise? Use <a href="#chaperone" className="link">Sign up to chaperone</a> instead.</>}
          </p>
          <div className="mt-5">
            <ReplyForm slug={ev.slug} dates={ev.finalDate ? [ev.finalDate] : d.dates} days={span} final={Boolean(ev.finalDate)} host={d.host} askHelp={d.askHelp} secondNight={second ? labels[d.days.length - 1] : undefined} />
          </div>
        </div>
      </section>

      {chaperoneSignup && (
        <section id="chaperone" className="card mt-10 scroll-mt-6 overflow-hidden" aria-labelledby="chaperone-h">
          <div className="bg-accent/25 px-5 py-4 @xl:px-6">
            <h2 id="chaperone-h" className="text-heading">Sign up to chaperone</h2>
            <p className="mt-1">For adults volunteering to supervise{d.overnight ? ", overnight too" : ""}. Not an RSVP for your kids.</p>
          </div>
          <div className="p-5 @xl:p-6">
            <p className="text-fg-muted">
              {moreLine ? `${moreLine} ` : ""}
              Only {d.host} sees your contact details; your first name shows under Who&rsquo;s coming. Bringing kids as well? Send <a href="#reply" className="link">RSVP for your family</a> for them too.
            </p>
            <div className="mt-5">
              <ReplyForm
                slug={ev.slug}
                dates={ev.finalDate ? [ev.finalDate] : d.dates}
                days={span}
                final={Boolean(ev.finalDate)}
                host={d.host}
                chaperone={d.overnight ? "overnight" : "day"}
                secondNight={second ? labels[d.days.length - 1] : undefined}
              />
            </div>
          </div>
        </section>
      )}

      <section className="mt-10 grid gap-5 @xl:grid-cols-[auto_1fr] @xl:items-start" aria-labelledby="own-h">
        <Mark size={48} />
        <div>
          <h2 id="own-h" className="text-heading">What&rsquo;s a read-a-thon?</h2>
          <p className="mt-2">
            A group reads a whole book aloud in one go: no skipping, one voice at a time, and everyone reads some of it. Most people have
            never heard a whole book read through. {m.title} takes about {fmtHours(readingHours(m.words))} hours of reading.
          </p>
          <p className="mt-4 font-semibold">Run your own, free:</p>
          <div className="mt-2 flex flex-wrap gap-3">
            <Link href="/read-a-thons" className="btn-secondary">Plan a read-a-thon</Link>
            <Link href="/start" className="btn-secondary">Start a book club</Link>
          </div>
          <p className="mt-3 text-sm text-fg-muted">
            Made with <Link href="/" className="underline">Read Upstream</Link>: free tools for book clubs and read-a-thons. No ads, nothing to sell.
          </p>
        </div>
      </section>
    </div>
  );
}
