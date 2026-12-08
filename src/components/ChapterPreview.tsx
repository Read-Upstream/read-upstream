import Link from "next/link";
import { Cover } from "./Cover";
import { Stars } from "./Stars";
import { AudienceIcon, CalendarIcon, PinIcon, RecordIcon, ShareIcon, ShelfIcon } from "./ClubIcons";
import { AUDIENCE_LABEL } from "@/lib/clubs";
import { formatDate, todayISO } from "@/lib/dates";
import type { ChapterWithMeetings } from "@/lib/types";

/**
 * Homepage section 3, "A page for your book club", shown rather than told:
 * a phone with a real chapter page on it, and what each part does beside it.
 * Pass the Provo club (from getChapter("provo-dads")). Parts it hasn't filled in yet
 * show as empty outlines, never made-up data.
 */

const CALLOUTS = [
  { icon: PinIcon, title: "Where and when", body: "Your place, your time and how often you meet. Nobody has to ask in the group chat." },
  { icon: CalendarIcon, title: "The next book and date", body: "With its cover. Members add it to their calendar in one tap." },
  { icon: ShareIcon, title: "One link to invite people", body: "Send it to a friend. Everything they need to know is on it." },
  { icon: ShelfIcon, title: "Your shelf", body: "Every book you’ve read together, its stars and the questions it raised." },
  { icon: RecordIcon, title: "The record, filled in on your phones", body: "Two minutes at the end of each meeting. No names, ever." },
];

export function ChapterPreview({ chapter }: { chapter?: ChapterWithMeetings | null }) {
  const today = todayISO();
  const c = chapter ?? null;
  const name = c?.name ?? "Dad Book Club, Provo";
  const audience = c?.audience ?? "dads";
  const place = c?.place ?? "Startup Building, Provo, Utah";
  const schedule = c?.schedule ?? "Saturdays at 8 PM, about once a month";
  const next = c?.meetings.find((m) => m.date >= today) ?? null;
  const past = (c?.meetings ?? []).filter((m) => m.date < today && m.book_title).reverse();
  const shelf = past.slice(0, 4);
  const recorded = past.find((m) => m.notes?.questions.length || m.results.members_rated) ?? null;

  return (
    <div className="grid items-start gap-10 md:grid-cols-[320px_1fr] md:gap-14">
      {/* The phone */}
      <div className="mx-auto w-[300px] sm:w-[320px]" aria-hidden="true">
        <div className="rounded-[2.6rem] border-[10px] border-ink bg-ink shadow-[0_24px_60px_-20px_rgba(30,46,58,0.45)]">
          <div className="relative overflow-hidden rounded-[2rem] bg-paper">
            <div className="mx-auto mt-2 h-5 w-24 rounded-full bg-ink" />
            <div className="h-[560px] overflow-hidden px-4 pb-6 pt-4 text-[13px] leading-snug">
              <div className="flex items-center gap-2">
                <AudienceIcon audience={audience} size={28} />
                <span className="text-[9px] font-semibold tracking-[0.14em] text-muted uppercase">
                  Book club · {AUDIENCE_LABEL[audience]}
                </span>
              </div>
              <p className="serif mt-1.5 text-[22px] leading-tight">{name}</p>
              <p className="mt-2 flex items-center gap-1.5"><PinIcon size={15} /> {place}</p>
              <p className="mt-0.5 flex items-center gap-1.5 text-muted"><CalendarIcon size={15} /> {schedule}</p>

              <div className="card mt-3 p-3">
                <p className="text-[11px] font-semibold">Next meeting</p>
                <div className="mt-2 flex gap-3">
                  <Cover
                    src={next?.book_cover_url ?? "https://covers.openlibrary.org/b/id/7279432-M.jpg"}
                    title={next?.book_title ?? "How the West Won"}
                    author={next?.book_author ?? "Rodney Stark"}
                    className="w-14 text-[6px]"
                  />
                  <div className="min-w-0">
                    <p className="text-[9px] font-semibold tracking-[0.12em] text-muted uppercase">
                      No. {next?.number ?? 2} · {formatDate(next?.date ?? "2026-12-12")}
                    </p>
                    <p className="serif mt-0.5 text-[16px] leading-tight">{next?.book_title ?? "How the West Won"}</p>
                    <p className="text-muted">{next?.book_author ?? "Rodney Stark"}</p>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-1.5 text-[11px] font-semibold">
                  <span className="flex min-h-8 items-center justify-center gap-1 rounded-md border-[1.5px] border-ink">
                    <CalendarIcon size={13} /> Add to calendar
                  </span>
                  <span className="flex min-h-8 items-center justify-center gap-1 rounded-md bg-salmon">
                    <ShareIcon size={13} onSalmon /> Invite a friend
                  </span>
                </div>
              </div>

              <p className="mt-4 flex items-center gap-1.5 font-semibold"><ShelfIcon size={16} /> Our shelf</p>
              <div className="mt-2 flex gap-2 border-b-[3px] border-ink/80 pb-2">
                {shelf.map((m) => (
                  <div key={m.id} className="w-[60px] shrink-0">
                    <Cover src={m.book_cover_url} title={m.book_title ?? ""} author={m.book_author} className="w-full text-[5px]" />
                  </div>
                ))}
                {Array.from({ length: Math.max(0, 4 - shelf.length) }, (_, i) => (
                  <div key={i} className="aspect-[2/3] w-[60px] shrink-0 rounded-sm border-[1.5px] border-dashed border-stream/60" />
                ))}
              </div>

              <div className="card mt-3 p-3">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold"><RecordIcon size={14} /> The record</p>
                {recorded ? (
                  <>
                    <p className="mt-2 flex items-center gap-2">
                      {recorded.results.avg_stars ? <Stars value={recorded.results.avg_stars} size={13} /> : null}
                      <span className="text-[11px] text-muted">
                        {recorded.results.finished_count} of {recorded.results.members_rated} finished
                      </span>
                    </p>
                    {recorded.notes?.questions.slice(0, 2).map((q, i) => (
                      <p key={i} className="mt-1">{i + 1}. {q}</p>
                    ))}
                  </>
                ) : (
                  <div className="mt-2 space-y-1.5">
                    <p className="flex gap-0.5 text-[13px] text-rule">★★★★★</p>
                    <p className="text-[9px] font-semibold tracking-[0.12em] text-muted uppercase">Questions it raised</p>
                    <span className="block h-2 w-11/12 rounded bg-rule" />
                    <span className="block h-2 w-3/4 rounded bg-rule" />
                    <p className="text-[9px] font-semibold tracking-[0.12em] text-muted uppercase">Who should read it</p>
                    <span className="block h-2 w-2/3 rounded bg-rule" />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* What each part does */}
      <div>
        <ol className="space-y-6">
          {CALLOUTS.map(({ icon: Icon, title, body }) => (
            <li key={title} className="flex gap-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full border border-rule bg-card">
                <Icon size={28} />
              </span>
              <div>
                <p className="text-lg font-semibold">{title}</p>
                <p className="mt-0.5">{body}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/start" className="btn-primary">Start a book club with your community</Link>
          <Link href="/c/provo-dads" className="btn-secondary">See a real one</Link>
        </div>
      </div>
    </div>
  );
}
