import type { ReactNode } from "react";
import { DemoPhone } from "@/components/DemoPhone";
import { RecordClient } from "@/app/c/[slug]/m/[number]/RecordClient";
import { MeetingHeader } from "@/components/MeetingCard";
import { Stars } from "@/components/Stars";
import { todayISO } from "@/lib/dates";
import { publicReviewsFor, type PublicTake } from "@/lib/meetings";
import type { ChapterWithMeetings, Meeting } from "@/lib/types";

/**
 * Homepage section 4: the real meeting record form (RecordClient, the same component members fill in
 * on the meeting page, /c/[slug]/m/[number]) in a DemoPhone, so it changes whenever the form does.
 * Above it, three members' stars and reviews, as on the meeting page, so a visitor sees what a club fills in together
 * (Jordan, 11 Dec). It shows the club's latest filled-in record when three members shared a review of it with everyone;
 * otherwise a sample meeting with three sample members, so no real club is shown with words its members didn't write.
 * Demo mode: the form never reads from or saves to the server.
 */

type DemoTake = { by: string; stars: number; text: string };

/** The sample meeting's three members. */
const SAMPLE_TAKES: DemoTake[] = [
  { by: "Maya", stars: 5, text: "I underlined half of it. The idea that we choose our attitude when everything else is taken stayed with me all week." },
  { by: "Daniel", stars: 4, text: "Hard to read in places, but it made me put my phone down and call my dad." },
  { by: "Priya", stars: 4, text: "Short enough to finish in a weekend. The second half started our best conversation yet." },
];

/** Used only until the club has a record with questions in it. */
const SAMPLE: Meeting = {
  id: "demo",
  chapter_id: "demo",
  number: 4,
  date: "2026-03-14",
  book_title: "Man’s Search for Meaning",
  book_author: "Viktor Frankl",
  book_cover_url: "https://covers.openlibrary.org/b/isbn/9780807014271-M.jpg",
  date_precision: "day",
  club_rating: null,
  imported: false,
  notes: {
    questions: [
      "Can you choose your attitude when you can't choose anything else?",
      "Where do we look for meaning now that we used to look elsewhere?",
    ],
    who_should_read: "Anyone who feels stuck",
    books_mentioned: ["The Gulag Archipelago", "Meditations"],
    next_book_title: null,
    next_date: null,
  },
  results: { members_rated: 3, finished_count: 3, avg_stars: 4.3 },
};

export async function RecordDemo({ chapter, aside }: { chapter?: ChapterWithMeetings | null; aside?: ReactNode }) {
  const today = todayISO();
  const meetings = chapter?.meetings ?? [];
  const latest = [...meetings].reverse().find((m) => m.date < today && !m.imported && (m.notes?.questions.length ?? 0) > 0) ?? null;
  const shared = latest ? ((await publicReviewsFor([latest.id]).catch(() => ({} as Record<string, PublicTake[]>)))[latest.id] ?? []) : [];
  const realTakes = shared.flatMap((t) => (t.text && t.stars ? [{ by: t.by ?? "A member", stars: t.stars, text: t.text }] : [])).slice(-3);
  const recorded = latest && realTakes.length === 3 ? latest : null;
  const meeting = recorded ?? SAMPLE;
  const takes = recorded ? realTakes : SAMPLE_TAKES;
  const clubName = recorded ? chapter!.name : "Your book club";
  const next = recorded ? meetings.find((m) => m.number === recorded.number + 1) ?? null : null;

  return (
    <div className="grid items-start gap-10 md:grid-cols-[320px_1fr] md:gap-14">
      <DemoPhone label={`Example: the meeting record for ${meeting.book_title ?? "a book"}, as it looks on a phone`} className="mx-auto">
        <div className="page page-form pb-16 pt-6">
          <p className="eyebrow">{clubName} · Meeting record</p>
          <div className="mt-3">
            <MeetingHeader m={meeting} time={chapter?.meeting_time ?? null} />
          </div>
          {/* The same look as the members' takes under "Your take on the book" on the meeting page. */}
          <section className="card mt-6 p-5" aria-label="What three members thought">
            <h2 className="text-subheading">What members thought</h2>
            <ul className="mt-4 space-y-4">
              {takes.map((t, i) => (
                <li key={i} className={i ? "border-t border-line pt-4" : ""}>
                  <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                    {t.by}
                    <Stars value={t.stars} size={14} />
                  </p>
                  <p className="serif mt-1 text-lg leading-snug">{t.text}</p>
                </li>
              ))}
            </ul>
          </section>
          <RecordClient
            demo
            slug={recorded ? chapter!.slug : "demo"}
            number={meeting.number}
            meetingTime={chapter?.meeting_time ?? null}
            initial={{ meeting, next }}
          />
        </div>
      </DemoPhone>
      {aside}
    </div>
  );
}
