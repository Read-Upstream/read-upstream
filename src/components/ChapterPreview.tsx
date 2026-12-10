import Link from "next/link";
import { Cover } from "./Cover";
import { Stars } from "./Stars";
import { AudienceIcon, CalendarIcon, ListIcon, PinIcon, RecordIcon, ShareIcon, ShelfIcon } from "./ClubIcons";
import { FeatureCallouts, type Callout } from "./FeatureCallouts";
import { AUDIENCE_LABEL } from "@/lib/clubs";
import { formatDate, todayISO } from "@/lib/dates";
import type { ChapterWithMeetings } from "@/lib/types";

/**
 * Homepage section 3, "A page for your book club", shown rather than told:
 * a phone with a real chapter page on it, and what each part does beside it.
 * Pass the Provo club (from getChapter("provo-dads")). Parts it hasn't filled in yet
 * show as empty outlines, never made-up data.
 */

const TOP: Callout[] = [
  {
    icon: ListIcon,
    title: "Members propose the next book",
    body: "Anyone in the club can suggest a book and everyone votes. Weekly switch-up picks from your club's reading mix keep good options coming.",
  },
  {
    icon: CalendarIcon,
    title: "Every meeting on one page",
    body: "The next book, date and place, with RSVPs and add to calendar in one tap. Nobody has to dig through a group chat.",
  },
  {
    icon: ShareIcon,
    title: "Invite anyone with one link",
    body: "A short address and a QR code. A friend sees everything they need and joins in a minute.",
  },
];

const OTHER = [
  "Club emails and ready-made templates",
  "Reminders two days before each meeting",
  "Your shelf: every book, its stars and questions",
  "Bring your past books from before",
  "Download your club's record any time",
  "Organizer settings for invites and proposals",
  "Add it to your phone's home screen",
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
        <div className="rounded-device border-[10px] border-fg bg-band shadow-lg">
          <div className="relative overflow-hidden rounded-screen bg-page">
            <div className="mx-auto mt-2 h-5 w-24 rounded-full bg-band" />
            <div className="h-[560px] overflow-hidden px-4 pb-6 pt-4 text-[13px] leading-snug">
              <div className="flex items-center gap-2">
                <AudienceIcon audience={audience} size={28} />
                <span className="text-[9px] font-semibold tracking-[0.14em] text-fg-muted uppercase">
                  Book club · {AUDIENCE_LABEL[audience]}
                </span>
              </div>
              <p className="serif mt-1.5 text-[22px] leading-tight">{name}</p>
              <p className="mt-2 flex items-center gap-1.5"><PinIcon size={15} /> {place}</p>
              <p className="mt-0.5 flex items-center gap-1.5 text-fg-muted"><CalendarIcon size={15} /> {schedule}</p>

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
                    <p className="text-[9px] font-semibold tracking-[0.12em] text-fg-muted uppercase">
                      No. {next?.number ?? 2} · {formatDate(next?.date ?? "2026-12-12")}
                    </p>
                    <p className="serif mt-0.5 text-[16px] leading-tight">{next?.book_title ?? "How the West Won"}</p>
                    <p className="text-fg-muted">{next?.book_author ?? "Rodney Stark"}</p>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-1.5 text-[11px] font-semibold">
                  <span className="flex min-h-8 items-center justify-center gap-1 rounded-md border-[1.5px] border-fg">
                    <CalendarIcon size={13} /> Add to calendar
                  </span>
                  <span className="flex min-h-8 items-center justify-center gap-1 rounded-md bg-accent">
                    <ShareIcon size={13} onSalmon /> Invite a friend
                  </span>
                </div>
              </div>

              <p className="mt-4 flex items-center gap-1.5 font-semibold"><ShelfIcon size={16} /> Our shelf</p>
              <div className="mt-2 flex gap-2 border-b-[3px] border-fg/80 pb-2">
                {shelf.map((m) => (
                  <div key={m.id} className="w-[60px] shrink-0">
                    <Cover src={m.book_cover_url} title={m.book_title ?? ""} author={m.book_author} className="w-full text-[5px]" />
                  </div>
                ))}
                {Array.from({ length: Math.max(0, 4 - shelf.length) }, (_, i) => (
                  <div key={i} className="aspect-[2/3] w-[60px] shrink-0 rounded-sm border-[1.5px] border-dashed border-line-strong/60" />
                ))}
              </div>

              <div className="card mt-3 p-3">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold"><RecordIcon size={14} /> The record</p>
                {recorded ? (
                  <>
                    <p className="mt-2 flex items-center gap-2">
                      {recorded.results.avg_stars ? <Stars value={recorded.results.avg_stars} size={13} /> : null}
                      <span className="text-[11px] text-fg-muted">
                        {recorded.results.finished_count} of {recorded.results.members_rated} finished
                      </span>
                    </p>
                    {recorded.notes?.questions.slice(0, 2).map((q, i) => (
                      <p key={i} className="mt-1">{i + 1}. {q}</p>
                    ))}
                  </>
                ) : (
                  <div className="mt-2 space-y-1.5">
                    <p className="flex gap-0.5 text-[13px] text-line">★★★★★</p>
                    <p className="text-[9px] font-semibold tracking-[0.12em] text-fg-muted uppercase">Questions it raised</p>
                    <span className="block h-2 w-11/12 rounded-sm bg-line" />
                    <span className="block h-2 w-3/4 rounded-sm bg-line" />
                    <p className="text-[9px] font-semibold tracking-[0.12em] text-fg-muted uppercase">Who should read it</p>
                    <span className="block h-2 w-2/3 rounded-sm bg-line" />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* What each part does */}
      <div>
        <FeatureCallouts items={TOP} more={OTHER} />
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/start" className="btn-primary">Start a book club with your community</Link>
          <Link href="/c/provo-dads" className="btn-secondary">See a real one</Link>
        </div>
      </div>
    </div>
  );
}
