import type { ReactNode } from "react";
import { DemoPhone } from "@/components/DemoPhone";
import { RecordClient } from "@/app/c/[slug]/m/[number]/RecordClient";
import { MeetingHeader } from "@/components/MeetingCard";
import { todayISO } from "@/lib/dates";
import type { ChapterWithMeetings, Meeting } from "@/lib/types";

/**
 * Homepage section 4: the real meeting record form (RecordClient, the same component members fill in
 * on the meeting page, /c/[slug]/m/[number]) in a DemoPhone, so it changes whenever the form does.
 * It shows the club's latest filled-in record. A club with none yet gets a sample meeting.
 * Demo mode: it never reads from or saves to the server.
 */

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
  results: { members_rated: 6, finished_count: 5, avg_stars: 4.2 },
};

export function RecordDemo({ chapter, aside }: { chapter?: ChapterWithMeetings | null; aside?: ReactNode }) {
  const today = todayISO();
  const meetings = chapter?.meetings ?? [];
  const recorded = [...meetings].reverse().find((m) => m.date < today && !m.imported && (m.notes?.questions.length ?? 0) > 0) ?? null;
  const meeting = recorded ?? SAMPLE;
  const next = recorded ? meetings.find((m) => m.number === recorded.number + 1) ?? null : null;

  return (
    <div className="grid items-start gap-10 md:grid-cols-[320px_1fr] md:gap-14">
      <DemoPhone label={`Example: the meeting record for ${meeting.book_title ?? "a book"}, as it looks on a phone`} className="mx-auto">
        <div className="page page-form pb-16 pt-6">
          <p className="eyebrow">{chapter?.name ?? "Your book club"} · Meeting record</p>
          <div className="mt-3">
            <MeetingHeader m={meeting} time={chapter?.meeting_time ?? null} />
          </div>
          <RecordClient
            demo
            slug={chapter?.slug ?? "demo"}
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
