"use client";

import { BackToApp } from "@/components/FromApp";
import type { WayBack } from "@/lib/app-return";
import { EditActions, Fact, SavedFacts } from "@/components/Saved";
import { useEffect, useMemo, useState, useSyncExternalStore, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { clubAddress } from "@/lib/club-address";
import { clubRoot } from "@/components/Breadcrumbs";
import {
  deleteMeetingAction,
  dismissProposal,
  importHistoryAction,
  pickProposal,
  removeMemberAction,
  resetInviteLink,
  saveDetails,
  saveMeetingAction,
  addPastMeetingAction,
  removePastBookAction,
  setRole,
  setWhoCanInvite,
  setInvitePrompt,
  setOpenJoin,
  setShowsWhere,
  setBannerOn,
  setSpoilersOk,
  setNoMeetingPlanned,
  setBookPicking,
  setPickRules,
  setMix,
  setProposalCap,
  type DetailsInput,
} from "@/app/club-actions";
import { InvitePanel, LeaveClub, ProposalList } from "../MemberArea";
import { PastBooksImport } from "./PastBooksImport";
import type { OrganizerData as OrganizerView } from "@/lib/organizer";
import type { Meeting } from "@/lib/types";
import {
  AUDIENCE_LABEL,
  CRITERIA_SUGGESTIONS,
  FREQUENCIES,
  WEEKDAYS,
  hidesWhere,
  isKidsClub,
  parseTime,
} from "@/lib/clubs";
import { addDays, formatDate, isUndated, todayISO } from "@/lib/dates";
import { meetingDateLabel, parseHistory, placeDates } from "@/lib/history";
import { forgetKey } from "@/lib/organizer-key";
import { SITE } from "@/lib/site";
import { BookPicker, type PickedBook } from "@/components/BookPicker";
import { AddressInput, type AddressValue } from "@/components/AddressInput";
import { Cover } from "@/components/Cover";
import { CopyShare } from "@/components/CopyShare";
import { AudienceIcon, CalendarIcon, ListIcon, RecordIcon, ShareIcon, ShelfIcon } from "@/components/ClubIcons";
import { GENRES, defaultMix } from "@/lib/genres";
import { GenreIcon } from "@/components/GenreIcons";
import { TAGS, mixLabel } from "@/lib/tag-list";
import { TIME_ZONES, isTimeZone } from "@/lib/where";
import { PageTitle } from "@/components/PageTitle";
import { WeightedVotingTip } from "@/components/WeightedVoting";

type Props = {
  slug: string;
  initial: OrganizerView;
  startInSetup: boolean;
  /** The app that sent them to start this club, to go back to (docs/api.md). */
  back: WayBack | null;
  /** The first book that app filled in. */
  firstBook: PickedBook | null;
};
type Auth = { slug: string; key: string };

const noop = () => () => {};
function useOrigin() {
  return useSyncExternalStore(noop, () => window.location.origin, () => SITE.url);
}

/** Parse "Saturdays at 8 PM, about once a month" back into form values. */
function parseSchedule(schedule: string | null, time: string | null) {
  const wd = schedule ? WEEKDAYS.findIndex((w) => schedule.startsWith(w)) : -1;
  const freq = FREQUENCIES.find((f) => schedule?.toLowerCase().includes(f.label.toLowerCase()))?.id ?? "monthly";
  return { weekday: wd >= 0 ? wd : 6, time: parseTime(time) ?? "19:30", freq };
}

/** The first date on the given weekday at least `minDays` from today. */
function nextOn(weekday: number, minDays: number) {
  let d = addDays(todayISO(), minDays);
  for (let i = 0; i < 7; i++) {
    const day = new Date(d + "T12:00:00Z").getUTCDay();
    if (day === weekday) return d;
    d = addDays(d, 1);
  }
  return d;
}

function weekdayOf(iso: string) {
  return new Date(iso + "T12:00:00Z").getUTCDay();
}

function useAction(auth: Auth, setView: (v: OrganizerView) => void) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  function run(fn: () => Promise<{ ok: true; view: OrganizerView } | { ok: false; error: string }>, after?: () => void) {
    setError("");
    setSaved(false);
    start(async () => {
      try {
        const r = await fn();
        if (r.ok) {
          setView(r.view);
          setSaved(true);
          after?.();
        } else setError(r.error);
      } catch {
        setError("We couldn't save that. Check your connection and try again.");
      }
    });
  }
  return { pending, error, saved, run, auth };
}

export function OrganizerClient({ slug, initial, startInSetup, back, firstBook }: Props) {
  const [view, setView] = useState(initial);
  const [mode, setMode] = useState<"setup" | "dashboard">(startInSetup ? "setup" : "dashboard");
  // Organizers get in by signing in, so the actions carry no key (Jordan, 12 Dec).
  const auth = useMemo(() => ({ slug, key: "" }), [slug]);

  // An old organizer link this phone remembered isn't needed once the club is on the account.
  useEffect(() => forgetKey(slug), [slug]);

  // The club's web address changed in Edit club: move this page to it (the old one redirects anyway).
  const router = useRouter();
  const now = view.chapter.slug;
  useEffect(() => {
    if (now !== slug) router.replace(`/c/${now}/organize${window.location.search}#details`);
  }, [now, slug, router]);

  return mode === "setup" ? (
    <Setup auth={auth} view={view} setView={setView} onDone={() => setMode("dashboard")} back={back} firstBook={firstBook} />
  ) : (
    <Dashboard auth={auth} view={view} setView={setView} back={back} />
  );
}

// ---------------------------------------------------------------------------
// Setup: the follow-up step right after someone starts a club.
// ---------------------------------------------------------------------------

/** The visitor's own time zone, as a starting point for a virtual club. */
function browserZone() {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return isTimeZone(tz) ? tz : "America/New_York";
}

type Meets = { virtual: boolean; video: string; tz: string };

/** In person or virtual. Virtual clubs need a video call link (members only) and a time zone. */
function HowYouMeet({ value, onChange }: { value: Meets; onChange: (v: Meets) => void }) {
  const zones = TIME_ZONES.some((z) => z.id === value.tz) || !value.tz ? TIME_ZONES : [{ id: value.tz, label: value.tz, short: value.tz }, ...TIME_ZONES];
  return (
    <div className="space-y-4">
      <fieldset>
        <legend className="label">How you meet</legend>
        <div className="flex flex-wrap gap-2" role="group">
          {([
            [false, "In person"],
            [true, "Virtual, by video call"],
          ] as const).map(([v, label]) => (
            <button
              key={label}
              type="button"
              aria-pressed={value.virtual === v}
              onClick={() => onChange({ ...value, virtual: v, tz: v && !value.tz ? browserZone() : value.tz })}
              className="chip"
            >
              {label}
            </button>
          ))}
        </div>
      </fieldset>
      {value.virtual && (
        <div className="grid gap-5 sm:grid-cols-[1fr_16rem]">
          <div>
            <label htmlFor="video" className="label">Video call link</label>
            <input
              id="video"
              type="url"
              inputMode="url"
              required
              value={value.video}
              onChange={(e) => onChange({ ...value, video: e.target.value })}
              placeholder="e.g. https://zoom.us/j/123456789"
              maxLength={500}
              className="field"
            />
            <p className="mt-1 text-sm text-fg-muted">
              Zoom, Google Meet, Teams or any link. Only members see it, on meeting pages, calendar invites and reminders. Use a
              recurring link so it works every time; you can change it for one meeting.
            </p>
          </div>
          <div>
            <label htmlFor="tz" className="label">Time zone</label>
            <select id="tz" value={value.tz} onChange={(e) => onChange({ ...value, tz: e.target.value })} className="field">
              {zones.map((z) => <option key={z.id} value={z.id}>{z.label}</option>)}
            </select>
            <p className="mt-1 text-sm text-fg-muted">Your meeting time is in this zone. Members elsewhere also see it in their own time.</p>
          </div>
        </div>
      )}
    </div>
  );
}

const meetsInput = (m: Meets) => (m.virtual ? { virtual: true, video_url: m.video, time_zone: m.tz || browserZone() } : { virtual: false });

const NEW_STEPS = ["Name and place", "When you meet", "How you choose books", "First book", "Share"];
const EXISTING_STEPS = ["Your club", "When you meet", "What you’ve read", "Next meeting", "Bring your members"];

function Setup({
  auth,
  view,
  setView,
  onDone,
  back,
  firstBook,
}: {
  auth: Auth;
  view: OrganizerView;
  setView: (v: OrganizerView) => void;
  onDone: () => void;
  back: WayBack | null;
  firstBook: PickedBook | null;
}) {
  const c = view.chapter;
  const kids = isKidsClub(c.audience);
  const existing = view.existing;
  const STEPS = existing ? EXISTING_STEPS : NEW_STEPS;
  const [step, setStep] = useState(0);
  const act = useAction(auth, setView);
  const [founded, setFounded] = useState(c.founded?.slice(0, 7) ?? "");
  // Existing clubs: the pasted list, and the next meeting (the first upcoming one, or a new one after the last).
  const [history, setHistory] = useState<HistoryDraft>({ text: "", newestFirst: false, total: "" });
  const today = todayISO();
  const nextUp = c.meetings.find((m) => m.date >= today);
  const nextNumber = nextUp?.number ?? Math.max(0, ...c.meetings.map((m) => m.number)) + 1;

  // Step 1
  const [name, setName] = useState(c.name);
  const [place, setPlace] = useState(c.place ?? "");
  const [meets, setMeets] = useState<Meets>({ virtual: c.virtual, video: view.videoUrl ?? "", tz: c.time_zone ?? "" });
  const [address, setAddress] = useState<AddressValue>({ address: view.address ?? "", lat: view.lat, lng: view.lng });
  const [about, setAbout] = useState(c.about ?? "");
  const [ages, setAges] = useState(c.ages ?? "");
  // Step 2
  const sched = parseSchedule(c.schedule, c.meeting_time);
  const [weekday, setWeekday] = useState(c.schedule ? sched.weekday : kids ? 6 : 4);
  const [time, setTime] = useState(c.schedule ? sched.time : kids ? "10:00" : "19:30");
  const [freq, setFreq] = useState<string>(sched.freq);
  const [noTime, setNoTime] = useState(Boolean(c.schedule) && !c.meeting_time);
  const first = existing ? nextUp : c.meetings.find((m) => m.number === 1);
  const [date, setDate] = useState(first?.date ?? nextOn(weekday, 21));
  const [dateTouched, setDateTouched] = useState(Boolean(first));
  // Step 3
  const suggestions = CRITERIA_SUGGESTIONS[c.audience];
  const [criteria, setCriteria] = useState<string[]>(c.criteria);
  const [custom, setCustom] = useState("");
  // Step 4
  const [book, setBook] = useState<PickedBook | null>(
    first?.book_title ? { title: first.book_title, author: first.book_author ?? "" } : firstBook,
  );

  const next = () => setStep((s) => Math.min(s + 1, STEPS.length - 1));

  function save() {
    if (existing) {
      if (step === 0) act.run(() => saveDetails(auth, { name, place, about, ages, founded, ...meetsInput(meets), ...(meets.virtual ? {} : { address }) }), next);
      if (step === 1) act.run(() => saveDetails(auth, noTime ? { freq, noTime } : { weekday, time, freq }), next);
      if (step === 2) {
        if (!history.text.trim()) return next();
        act.run(
          () => importHistoryAction(auth, { text: history.text, newestFirst: history.newestFirst, total: history.total ? Number(history.total) : null }),
          next,
        );
      }
      if (step === 3)
        act.run(async () => {
          const r = await saveMeetingAction(auth, { number: nextNumber, date, title: book?.title ?? "", author: book?.author ?? "" });
          if (!r.ok) return r;
          return saveDetails(auth, { setup_done: true });
        }, next);
      return;
    }
    if (step === 0) act.run(() => saveDetails(auth, { name, place, about, ages, ...meetsInput(meets), ...(meets.virtual ? {} : { address }) }), next);
    if (step === 1)
      act.run(async () => {
        const r = await saveDetails(auth, { weekday, time, freq });
        if (!r.ok) return r;
        return saveMeetingAction(auth, { number: 1, date, title: first?.book_title ?? "", author: first?.book_author ?? "" });
      }, next);
    if (step === 2) act.run(() => saveDetails(auth, { criteria }), next);
    if (step === 3)
      act.run(async () => {
        const r = await saveMeetingAction(auth, { number: 1, date, title: book?.title ?? "", author: book?.author ?? "" });
        if (!r.ok) return r;
        return saveDetails(auth, { setup_done: true });
      }, next);
  }

  const placeHint = kids ? "e.g. Our living room, or the library story room" : "e.g. Our living room, or the library’s meeting room";

  return (
    <div className="page py-8 sm:py-12">
      <div className="flex items-center gap-3">
        <AudienceIcon audience={c.audience} size={44} />
        <div>
          <p className="serif text-subheading leading-tight">{view.chapter.name}</p>
          <p className="text-sm text-fg-muted">{existing ? "Welcome" : "Your club is ready"} · {AUDIENCE_LABEL[c.audience]}</p>
        </div>
      </div>

      <ol className="mt-6 flex gap-1.5" aria-label="Setup steps">
        {STEPS.map((s, i) => (
          <li key={s} className="flex-1">
            <span className={`block h-1.5 rounded-full ${i <= step ? "bg-accent" : "bg-line"}`} />
            <span className="sr-only">
              {s}
              {i === step ? " (current)" : ""}
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-2 text-sm text-fg-muted">
        Step {step + 1} of {STEPS.length}
      </p>

      <PageTitle title={STEPS[step]} className="mt-4" />

      {back && step === 4 && (
        <div className="mb-8">
          <BackToApp back={back} text="Your club is ready." />
        </div>
      )}

      <div className="space-y-5">
        {step === 0 && (
          <>
            <div>
              <label htmlFor="name" className="label">Club name</label>
              <input id="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} className="field" />
              <p className="mt-1 text-sm text-fg-muted">
                {existing ? "Just as you call it." : "We suggested one. Make it yours, or keep it plain."}
              </p>
            </div>
            {existing && (
              <div>
                <label htmlFor="founded" className="label">Meeting since <span className="font-normal text-fg-muted">(optional)</span></label>
                <input id="founded" type="month" value={founded} max={today.slice(0, 7)} onChange={(e) => setFounded(e.target.value)} className="field sm:max-w-xs" />
                <p className="mt-1 text-sm text-fg-muted">Shows on your page as &ldquo;Meeting since&rdquo; the month you started.</p>
              </div>
            )}
            <HowYouMeet value={meets} onChange={setMeets} />
            {!meets.virtual && (
            <>
            <div>
              <label htmlFor="place" className="label">Name of location <span className="font-normal text-fg-muted">(optional)</span></label>
              <input id="place" value={place} onChange={(e) => setPlace(e.target.value)} placeholder={placeHint} maxLength={120} className="field" />
              <p className="mt-1 text-sm text-fg-muted">This shows on your public page.</p>
            </div>
              <div>
                <label htmlFor="address" className="label">Address</label>
                <AddressInput id="address" value={address} onChange={setAddress} auth={auth} />
                <p className="mt-1 text-sm text-fg-muted">Only members see the address. Pick it from the list so it lands right on the map.</p>
              </div>
            </>
            )}
            {kids && (
              <div>
                <label htmlFor="ages" className="label">Kids&rsquo; ages</label>
                <input id="ages" value={ages} onChange={(e) => setAges(e.target.value)} placeholder="e.g. Ages 8 to 12" maxLength={40} className="field sm:max-w-xs" />
              </div>
            )}
            <div>
              <label htmlFor="about" className="label">One line about the club <span className="font-normal text-fg-muted">(optional)</span></label>
              <input
                id="about"
                value={about}
                onChange={(e) => setAbout(e.target.value)}
                placeholder={kids ? "e.g. Neighborhood kids reading the classics together" : "e.g. A few friends reading books worth arguing about"}
                maxLength={280}
                className="field"
              />
            </div>
          </>
        )}

        {step === 1 && (
          <>
            {existing && (
              <label className="flex cursor-pointer items-start gap-3">
                <input type="checkbox" checked={noTime} onChange={(e) => setNoTime(e.target.checked)} className="check mt-1" />
                <span>We don&rsquo;t have a set day or time</span>
              </label>
            )}
            {!(existing && noTime) && <fieldset>
              <legend className="label">Day</legend>
              <div className="grid grid-cols-7 gap-1.5">
                {WEEKDAYS.map((w, i) => (
                  <button
                    key={w}
                    type="button"
                    aria-pressed={weekday === i}
                    onClick={() => {
                      setWeekday(i);
                      if (!dateTouched) setDate(nextOn(i, 21));
                    }}
                    className="chip min-h-12 px-0 text-sm"
                  >
                    <span aria-hidden="true">{w.slice(0, 3)}</span>
                    <span className="sr-only">{w}</span>
                  </button>
                ))}
              </div>
            </fieldset>}
            <div className="grid gap-5 sm:grid-cols-2">
              {!(existing && noTime) && <div>
                <label htmlFor="time" className="label">
                  Time{meets.virtual && meets.tz ? <span className="font-normal text-fg-muted"> ({TIME_ZONES.find((z) => z.id === meets.tz)?.short ?? meets.tz} time)</span> : null}
                </label>
                <input id="time" type="time" value={time} onChange={(e) => setTime(e.target.value)} step={900} className="field" />
              </div>}
              <div>
                <label htmlFor="freq" className="label">How often</label>
                <select id="freq" value={freq} onChange={(e) => setFreq(e.target.value)} className="field">
                  {FREQUENCIES.map((f) => (
                    <option key={f.id} value={f.id}>{f.label}</option>
                  ))}
                </select>
              </div>
            </div>
            {!existing && <div>
              <label htmlFor="date" className="label">First meeting</label>
              <input
                id="date"
                type="date"
                value={date}
                min={todayISO()}
                onChange={(e) => {
                  setDate(e.target.value);
                  setDateTouched(true);
                }}
                className="field sm:max-w-xs"
              />
              <p className="mt-1 text-sm text-fg-muted">
                {date && weekdayOf(date) !== weekday
                  ? `Heads up: that's a ${WEEKDAYS[weekdayOf(date)].slice(0, -1)}.`
                  : "Three to four weeks out gives everyone time to read."}
              </p>
            </div>}
          </>
        )}

        {existing && step === 2 && <HistoryStep view={view} draft={history} setDraft={setHistory} />}

        {existing && step === 3 && (
          <>
            <p>No. {nextNumber}: when you meet next, and the book, if you&rsquo;ve chosen it.</p>
            <div>
              <label htmlFor="ndate" className="label">Date</label>
              <input id="ndate" type="date" value={date} min={today} onChange={(e) => setDate(e.target.value)} className="field sm:max-w-xs" />
              {date && weekdayOf(date) !== weekday && (
                <p className="mt-1 text-sm text-fg-muted">Heads up: that&rsquo;s a {WEEKDAYS[weekdayOf(date)].slice(0, -1)}.</p>
              )}
            </div>
            <BookPicker forKids={kids} value={book} onPick={setBook} />
          </>
        )}

        {existing && step === 4 && <BringMembersStep auth={auth} view={view} />}

        {!existing && step === 2 && (
          <>
            <p>
              A few plain rules make choosing easy and tell newcomers what you read. Tick the ones that fit, or write your
              own.
            </p>
            <ul className="space-y-2">
              {[...new Set([...suggestions, ...criteria])].map((s) => {
                const on = criteria.includes(s);
                return (
                  <li key={s}>
                    <label className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-md border-[1.5px] px-3 py-2 ${on ? "border-fg bg-surface" : "border-line"}`}>
                      <input
                        type="checkbox"
                        checked={on}
                        onChange={() => setCriteria((cs) => (on ? cs.filter((x) => x !== s) : [...cs, s]))}
                        className="check"
                      />
                      <span>{s}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const v = custom.trim();
                if (v && !criteria.includes(v)) setCriteria((cs) => [...cs, v]);
                setCustom("");
              }}
            >
              <input value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="Add your own rule" aria-label="Add your own rule" maxLength={200} className="field" />
              <button className="btn-secondary shrink-0">Add</button>
            </form>
          </>
        )}

        {!existing && step === 3 && (
          <>
            <p>
              For No. 1 on {formatDate(date)}. Books that many trusted lists agree on are a safe first pick.
            </p>
            <BookPicker forKids={kids} value={book} onPick={setBook} />
          </>
        )}

        {!existing && step === 4 && <ShareStep view={view} />}
      </div>

      {act.error && <p role="alert" className="mt-4 font-semibold">{act.error}</p>}

      <div className="mt-8 flex flex-wrap items-center gap-3 pt-6">
        {step < 4 ? (
          <>
            <button type="button" onClick={save} disabled={act.pending} className="btn-primary px-8">
              {act.pending
                ? step === 2 && existing
                  ? "Saving your books and finding covers…"
                  : "Saving…"
                : step === 3 && !book
                  ? existing
                    ? "We haven’t chosen yet"
                    : "We’ll choose at the first meeting"
                  : existing && step === 2 && !history.text.trim()
                    ? "Skip for now"
                    : "Save and continue"}
            </button>
            {existing && step === 3 && !nextUp && (
              <button
                type="button"
                disabled={act.pending}
                onClick={() => act.run(() => saveDetails(auth, { setup_done: true }), next)}
                className="btn-secondary"
              >
                No date yet
              </button>
            )}
            {step > 0 && (
              <button type="button" onClick={() => setStep((s) => s - 1)} className="link">
                Back
              </button>
            )}
            {back && (
              <a href={back.href} className="link" rel="noreferrer">
                Finish later, go back to {back.name}
              </a>
            )}
          </>
        ) : (
          <>
            <Link href={`/c/${view.chapter.slug}`} className="btn-primary">See your club page</Link>
            <button type="button" onClick={onDone} className="btn-secondary">Go to your club settings</button>
          </>
        )}
      </div>
    </div>
  );
}

/** Step 5: no key to save. The club is on their account; co-organizers are one tap in Members (Jordan, 12 Dec). */
function OnYourAccount({ view }: { view: OrganizerView }) {
  return (
    <p className="text-sm text-fg-muted">
      This club is on your account{view.me ? `, ${view.me.name}` : ""}. Sign in on any phone or computer to get back to these
      tools. Want help running it? Once someone joins, choose &ldquo;Make organizer&rdquo; next to their name in Members.
    </p>
  );
}

function ShareStep({ view }: { view: OrganizerView }) {
  const origin = useOrigin();
  const url = `${origin}/c/${view.chapter.slug}`;
  return (
    <>
      <p className="text-base">
        Your club page is live. Send it to the three or four people you have in mind. That&rsquo;s the whole invitation.
      </p>
      <div className="card p-5">
        <p className="label">Your club page</p>
        <p className="serif text-subheading break-all">{url.replace(/^https?:\/\//, "")}</p>
        <CopyShare url={url} shareLabel="Invite people" copyLabel="Copy club page link" className="mt-4" />
      </div>
      <OnYourAccount view={view} />
    </>
  );
}

// ---------------------------------------------------------------------------
// Dashboard: everything an organizer does after setup.
// ---------------------------------------------------------------------------

function Dashboard({ auth, view, setView, back }: { auth: Auth; view: OrganizerView; setView: (v: OrganizerView) => void; back: WayBack | null }) {
  const c = view.chapter;
  const origin = useOrigin();
  const url = `${origin}/c/${c.slug}`;
  const today = todayISO();
  const upcoming = c.meetings.filter((m) => m.date >= today);
  const past = c.meetings.filter((m) => m.date < today).reverse();
  const tonight = upcoming[0]?.date === today ? upcoming[0] : null;
  const recordable = tonight ?? past[0] ?? upcoming[0] ?? null;

  return (
    <div className="page py-8 sm:py-12">
      <PageTitle
        crumbs={[clubRoot(true, c.slug), { label: c.name, href: `/c/${c.slug}` }, { label: "Edit club" }]}
        title={c.name}
        action={
          <span className="flex flex-wrap items-center gap-4">
            <Link href={`/c/${c.slug}`} className="link">View club page</Link>
            <Link href={`/c/${c.slug}/dashboard`} className="btn-primary btn-sm">Done</Link>
          </span>
        }
      />

      {back && (
        <div className="mb-4">
          <BackToApp back={back} text="Your club is ready." />
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <section className="card p-5" aria-labelledby="invite">
          <div className="flex items-center gap-2">
            <ShareIcon size={28} />
            <h2 id="invite" className="text-subheading">Share the club page</h2>
          </div>
          <p className="mt-2 break-all text-sm">{url.replace(/^https?:\/\//, "")}</p>
          <CopyShare url={url} shareLabel="Share" copyLabel="Copy club page link" className="mt-4" />
          <p className="mt-3 text-xs text-fg-muted">Anyone can see this page. To let people join and propose books, send the invite link under Members and invites.</p>
        </section>
        {recordable && <RecordCard auth={auth} m={recordable} tonight={Boolean(tonight)} />}
        <section className="card p-5" aria-labelledby="emailclub">
          <h2 id="emailclub" className="text-subheading">Email the club</h2>
          <p className="mt-2 text-sm">
            Write once, or start from a ready-made email, and every member gets their own copy. Replies come to your inbox. You can also have some emails send themselves.
          </p>
          <Link href={`/c/${c.slug}/email`} className="btn-secondary mt-4">
            Write an email
          </Link>
          {!view.me && <p className="mt-2 text-xs text-fg-muted">You&rsquo;ll sign in first, so replies know where to go.</p>}
        </section>
        {view.next && (
          <section className="card p-5 sm:col-span-2" aria-labelledby="nextm">
            <h2 id="nextm" className="text-subheading">Next meeting: No. {view.next.number}</h2>
            <p className="mt-2">
              {view.next.yes === 0 ? "No RSVPs yet." : `${view.next.yes} coming${view.next.people > view.next.yes ? ` (${view.next.people} people in all)` : ""}`}
              {view.next.maybe > 0 ? ` · ${view.next.maybe} maybe` : ""}
              {view.next.host ? ` · hosted by ${view.next.host}` : ""}
            </p>
            {view.next.missing.length > 0 && <p className="mt-1 text-sm font-semibold">Still needs {view.next.missing.join(", ")}.</p>}
            <Link href={`/c/${c.slug}/m/${view.next.number}`} className="btn-secondary mt-4">
              {view.me ? "RSVPs, host and questions" : "Open the meeting page"}
            </Link>
            {!view.me && <p className="mt-2 text-xs text-fg-muted">Sign in to set the host and see who&rsquo;s coming.</p>}
          </section>
        )}
      </div>

      <Meetings auth={auth} view={view} setView={setView} />
      <PastBooksImport auth={auth} view={view} setView={setView} />
      <p className="mt-4 text-sm text-fg-muted">
        <a href={`/c/${c.slug}/download`} className="link">Download your club&rsquo;s record</a>: every
        meeting, rating and question, as a spreadsheet file. It&rsquo;s yours to keep.
      </p>
      <MixSection auth={auth} view={view} setView={setView} />
      <Members auth={auth} view={view} setView={setView} />
      {(view.chapter.open_signup || view.signups.length > 0) && <Signups view={view} />}
      <Details auth={auth} view={view} setView={setView} />

      <div className="mt-10 space-y-4">
        {view.me && (
          <p className="text-sm text-fg-muted">
            Signed in as {view.me.name}. You can open these tools from any device by signing in.
          </p>
        )}
      </div>
    </div>
  );
}

function RecordCard({ auth, m, tonight }: { auth: Auth; m: Meeting; tonight: boolean }) {
  return (
    <section className="card p-5" aria-labelledby="rec">
      <div className="flex items-center gap-2">
        <RecordIcon size={28} />
        <h2 id="rec" className="text-subheading">{tonight ? "Today’s record" : `Record for No. ${m.number}`}</h2>
      </div>
      <p className="mt-2 text-sm">
        At the end of the meeting, members open the meeting page on their phones, signed in, and fill in the record together.
      </p>
      <Link href={`/c/${auth.slug}/m/${m.number}#record`} className="btn-primary mt-4">
        Open the record
      </Link>
    </section>
  );
}

function Meetings({ auth, view, setView }: { auth: Auth; view: OrganizerView; setView: (v: OrganizerView) => void }) {
  const c = view.chapter;
  const [editing, setEditing] = useState<number | null>(null);
  const [addingPast, setAddingPast] = useState(false);
  const last = c.meetings[c.meetings.length - 1];
  const sched = parseSchedule(c.schedule, c.meeting_time);
  const weeks = FREQUENCIES.find((f) => f.id === sched.freq)?.weeks ?? 4;
  const newNumber = (last?.number ?? 0) + 1;
  const newDate = last && last.date >= todayISO() ? addDays(last.date, weeks * 7) : nextOn(sched.weekday, 14);
  const lastUndated = isUndated(last?.date);

  return (
    <section className="mt-10" aria-labelledby="meetings">
      <div className="flex items-center gap-2">
        <CalendarIcon size={28} />
        <h2 id="meetings" className="text-heading">Meetings and books</h2>
      </div>
      <ol className="mt-4 space-y-3">
        {[...c.meetings].reverse().map((m) => (
          <li key={m.id} className="card p-4">
            {editing === m.number ? (
              <MeetingEditor
                auth={auth}
                view={view}
                setView={setView}
                number={m.number}
                date={m.date}
                canWait={m.number === last?.number}
                book={m.book_title ? { title: m.book_title, author: m.book_author ?? "" } : null}
                canDelete={m.number === last?.number && m.date >= todayISO() && !m.notes && !m.results.members_rated}
                onClose={() => setEditing(null)}
              />
            ) : (
              <div className="flex items-center gap-4">
                <Cover src={m.book_cover_url} title={m.book_title ?? "To be chosen"} author={m.book_author} className="w-12" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-fg-muted">
                    No. {m.number}
                    {meetingDateLabel(m) ? ` · ${meetingDateLabel(m)}` : ""}
                    {m.date < todayISO() ? " · past" : ""}
                  </p>
                  <p className="serif text-subheading leading-tight">{m.book_title ?? "Book to be chosen"}</p>
                  {m.book_author && <p className="text-sm text-fg-muted">{m.book_author}</p>}
                  {m.date <= todayISO() && !m.imported && (
                    <Link href={`/c/${c.slug}/m/${m.number}#came`} className="link text-sm">Who came</Link>
                  )}
                </div>
                {m.imported && !m.notes && !m.results.members_rated && (
                  <RemovePastBook auth={auth} setView={setView} number={m.number} />
                )}
                <button type="button" onClick={() => setEditing(m.number)} className="btn-secondary btn-sm">
                  Edit
                </button>
              </div>
            )}
          </li>
        ))}
      </ol>
      <NoMeetingPlanned auth={auth} view={view} setView={setView} />
      {editing === newNumber ? (
        <div className="card mt-3 p-4">
          <MeetingEditor
            auth={auth}
            view={view}
            setView={setView}
            number={newNumber}
            date={newDate}
            canWait
            book={null}
            canDelete={false}
            onClose={() => setEditing(null)}
            isNew
          />
        </div>
      ) : lastUndated ? (
        <p className="mt-3 text-sm text-fg-muted">Set a date for No. {last.number} before adding No. {newNumber}.</p>
      ) : (
        <button type="button" onClick={() => setEditing(newNumber)} className="btn-secondary mt-3">
          Add meeting No. {newNumber}
        </button>
      )}
      {addingPast ? (
        <div className="card mt-3 p-4">
          <PastMeetingEditor auth={auth} view={view} setView={setView} onClose={() => setAddingPast(false)} />
        </div>
      ) : (
        <button type="button" onClick={() => setAddingPast(true)} className="btn-quiet mt-3 sm:ml-2">
          Add a meeting that already happened
        </button>
      )}
    </section>
  );
}

/**
 * No upcoming meeting planned (Jordan, 16 Dec): a club needn't always have a next meeting. Ticked, the club page and
 * My Book Clubs say so instead of asking for one. Only while nothing is on the calendar; adding a meeting unticks it.
 */
function NoMeetingPlanned({ auth, view, setView }: { auth: Auth; view: OrganizerView; setView: (v: OrganizerView) => void }) {
  const c = view.chapter;
  const act = useAction(auth, setView);
  const ahead = c.meetings.find((m) => m.date >= todayISO());
  return (
    <div className="mt-4">
      <label className={`flex items-start gap-3 ${ahead ? "" : "cursor-pointer"}`}>
        <input
          type="checkbox"
          checked={Boolean(c.no_meeting_planned) && !ahead}
          disabled={Boolean(ahead) || act.pending}
          onChange={(e) => act.run(() => setNoMeetingPlanned(auth, e.target.checked))}
          className="check mt-1"
        />
        <span>
          <span className="font-semibold">No upcoming meeting planned</span>
          <span className="block text-sm text-fg-muted">
            {ahead ? (
              <>
                No. {ahead.number} is on the calendar. To clear it,{" "}
                <Link href={`/c/${c.slug}/m/${ahead.number}/cancel`} className="underline">cancel No. {ahead.number}</Link> first.
              </>
            ) : (
              "Your club page and members’ My Book Clubs say no meeting is planned, instead of a next meeting. Adding a meeting clears this."
            )}
          </span>
        </span>
      </label>
      {act.error && <p role="alert" className="mt-2 font-semibold">{act.error}</p>}
    </div>
  );
}

/** Takes a book from the reading history back off, after a second tap. Later meetings move down a number. */
function RemovePastBook({ auth, setView, number }: { auth: Auth; setView: (v: OrganizerView) => void; number: number }) {
  const [sure, setSure] = useState(false);
  const act = useAction(auth, setView);
  if (!sure)
    return (
      <button type="button" onClick={() => setSure(true)} className="btn-quiet btn-sm">
        Remove
      </button>
    );
  return (
    <span className="flex items-center gap-2 text-sm">
      {act.error ? <span role="alert">{act.error}</span> : <span>Remove?</span>}
      <button type="button" disabled={act.pending} onClick={() => act.run(() => removePastBookAction(auth, number))} className="btn-secondary btn-sm">
        {act.pending ? "Removing…" : "Yes"}
      </button>
      <button type="button" onClick={() => setSure(false)} className="btn-quiet btn-sm">No</button>
    </span>
  );
}

/**
 * A meeting that already happened, such as one before the club came here. Saved, it shows in the list above
 * with a "Who came" link to its page, where the organizer ticks members and adds people who haven't joined yet.
 */
function PastMeetingEditor({ auth, view, setView, onClose }: { auth: Auth; view: OrganizerView; setView: (v: OrganizerView) => void; onClose: () => void }) {
  const [date, setDate] = useState("");
  const [book, setBook] = useState<PickedBook | null>(null);
  const act = useAction(auth, setView);
  const yesterday = addDays(todayISO(), -1);
  return (
    <div className="space-y-4">
      <p className="font-semibold">A meeting that already happened</p>
      <p className="help">
        For a meeting before your club was on Read Upstream. It goes in by date, so later meetings move up a number.
        After you save, open it with Who came to tick who was there.
      </p>
      <div>
        <label htmlFor="past-date" className="label">Date it happened</label>
        <input id="past-date" type="date" max={yesterday} value={date} onChange={(e) => setDate(e.target.value)} className="field sm:max-w-xs" />
      </div>
      <div>
        <p className="label">Book</p>
        <BookPicker forKids={isKidsClub(view.chapter.audience)} value={book} onPick={setBook} />
      </div>
      {act.error && <p role="alert" className="font-semibold">{act.error}</p>}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={act.pending || !date || !book}
          className="btn-primary"
          onClick={() => act.run(() => addPastMeetingAction(auth, { date, title: book?.title ?? "", author: book?.author ?? "" }), onClose)}
        >
          {act.pending ? "Saving…" : "Save"}
        </button>
        <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
      </div>
    </div>
  );
}

function MeetingEditor({
  auth,
  view,
  setView,
  number,
  date: date0,
  book: book0,
  canDelete,
  canWait = false,
  onClose,
  isNew = false,
}: {
  auth: Auth;
  view: OrganizerView;
  setView: (v: OrganizerView) => void;
  number: number;
  date: string;
  book: PickedBook | null;
  canDelete: boolean;
  /** The last meeting can wait for a date, for clubs that pick it at the meeting before. */
  canWait?: boolean;
  onClose: () => void;
  isNew?: boolean;
}) {
  const [date, setDate] = useState(isUndated(date0) ? "" : date0);
  const [later, setLater] = useState(isUndated(date0));
  const [book, setBook] = useState<PickedBook | null>(book0);
  const act = useAction(auth, setView);
  return (
    <div className="space-y-4">
      <p className="font-semibold">{isNew ? `New meeting, No. ${number}` : `No. ${number}`}</p>
      <div>
        <label htmlFor={`d${number}`} className="label">Date</label>
        {!later && <input id={`d${number}`} type="date" value={date} onChange={(e) => setDate(e.target.value)} className="field sm:max-w-xs" />}
        {canWait && (
          <label className="mt-2 flex cursor-pointer items-start gap-3">
            <input type="checkbox" checked={later} onChange={(e) => setLater(e.target.checked)} className="check mt-1" />
            <span>We&rsquo;ll decide the date together at the meeting before</span>
          </label>
        )}
      </div>
      <div>
        <p className="label">Book</p>
        <BookPicker forKids={isKidsClub(view.chapter.audience)} value={book} onPick={setBook} />
      </div>
      {act.error && <p role="alert" className="font-semibold">{act.error}</p>}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={act.pending}
          className="btn-primary"
          onClick={() =>
            act.run(() => saveMeetingAction(auth, { number, date: later ? "" : date, title: book?.title ?? "", author: book?.author ?? "" }), onClose)
          }
        >
          {act.pending ? "Saving…" : "Save"}
        </button>
        <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
        {canDelete && (
          <button
            type="button"
            disabled={act.pending}
            onClick={() => act.run(() => deleteMeetingAction(auth, number), onClose)}
            className="ml-auto font-semibold underline"
          >
            Remove this meeting
          </button>
        )}
      </div>
    </div>
  );
}

/** Club page details: saved, they read as facts; the form opens only from Edit (design system: Saved, then edit). */
function Details({ auth, view, setView }: { auth: Auth; view: OrganizerView; setView: (v: OrganizerView) => void }) {
  const [editing, setEditing] = useState(false);
  const c = view.chapter;
  const kids = isKidsClub(c.audience);
  return (
    <section className="mt-10" aria-labelledby="details">
      <div className="flex items-center gap-2">
        <ShelfIcon size={28} />
        <h2 id="details" className="text-heading">Club page details</h2>
      </div>
      {editing ? (
        <DetailsForm auth={auth} view={view} setView={setView} onDone={() => setEditing(false)} />
      ) : (
        <SavedFacts className="card mt-4 p-5" onEdit={() => setEditing(true)}>
          <Fact label="Club name">{c.name}</Fact>
          <Fact label="Web address">{`${SITE.url.replace(/^https?:\/\//, "")}/c/${c.slug}`}</Fact>
          <Fact label="How you meet">{c.virtual ? "Virtual, by video call" : "In person"}</Fact>
          {!c.virtual && <Fact label="Name of location">{c.place}</Fact>}
          <Fact label="City">{c.town}</Fact>
          {!c.virtual && <Fact label="Address (members only)">{view.address}</Fact>}
          {c.virtual && <Fact label="Video call link (members only)">{view.videoUrl}</Fact>}
          {kids && <Fact label="Kids' ages">{c.ages}</Fact>}
          <Fact label="Meeting since">{c.founded ? monthLabelOf(c.founded) : null}</Fact>
          <Fact label="When">{c.schedule ? c.schedule : "No set day or time"}</Fact>
          <Fact label="Show times as">{c.time_format === "24h" ? "24-hour (19:30)" : "12-hour (7:30 PM)"}</Fact>
          <Fact label="One line about the club" wide>{c.about}</Fact>
          <Fact label="How you choose books">
            {c.criteria.length ? <ul className="list-fish space-y-1">{c.criteria.map((x) => <li key={x}>{x}</li>)}</ul> : null}
          </Fact>
          <Fact label="How a meeting runs">
            {c.format.length ? <ol className="list-decimal space-y-1 pl-5">{c.format.map((x) => <li key={x}>{x}</li>)}</ol> : null}
          </Fact>
          <Fact label="On What clubs are reading">{view.listed ? (view.shared ? "Shown" : "Shown after your first meeting here that 3 or more people finish and rate") : "Not shown"}</Fact>
          <Fact label="Email sign-ups on your page">{c.open_signup ? "On" : "Off"}</Fact>
        </SavedFacts>
      )}
    </section>
  );
}

/** Book picks by turns: how long a book may be. Saved, then edit. */
function PickRulesPanel({ auth, view, setView }: { auth: Auth; view: OrganizerView; setView: (v: OrganizerView) => void }) {
  const rules = view.pickRules;
  const [editing, setEditing] = useState(false);
  const [f, setF] = useState({ measure: rules.measure, limit: rules.limit == null ? "" : String(rules.limit), rule: rules.rule });
  const act = useAction(auth, setView);
  const unit = (m: string) => (m === "pages" ? "pages" : "hours of audiobook");
  const slug = view.chapter.slug;
  if (!editing)
    return (
      <SavedFacts
        className="mt-4 rounded-md bg-page p-4"
        note={
          <>
            Each pick: the member furthest behind their earned share, and at the meeting, proposes three books. Everyone votes for a first and a
            last choice, weighted by meetings they came to and books they finished, until 6 hours after the next meeting starts.{" "}
            <Link href={`/c/${slug}/pick`} className="link">Open book voting</Link>
          </>
        }
        onEdit={() => {
          setF({ measure: rules.measure, limit: rules.limit == null ? "" : String(rules.limit), rule: rules.rule });
          setEditing(true);
        }}
      >
        <Fact label="Longest book">{rules.limit == null ? "No limit" : `${rules.limit} ${unit(rules.measure)}`}</Fact>
        {rules.limit != null && <Fact label="Over the limit">{rules.rule === "hard" ? "Never: every book must fit" : "One of the three may run long"}</Fact>}
      </SavedFacts>
    );
  return (
    <form
      className="mt-4 space-y-4 rounded-md bg-page p-4"
      onSubmit={(e) => {
        e.preventDefault();
        act.run(() => setPickRules(auth, { measure: f.measure, limit: f.limit.trim() ? Number(f.limit) : null, rule: f.rule, days: rules.days }), () => setEditing(false));
      }}
    >
      <fieldset>
        <legend className="label">Measure length in</legend>
        <div className="segmented">
          {([["pages", "Pages"], ["hours", "Audiobook hours"]] as const).map(([v, l]) => (
            <button key={v} type="button" className="segment" aria-pressed={f.measure === v} onClick={() => setF({ ...f, measure: v })}>
              {l}
            </button>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor="pick-limit" className="label">
          Longest book, in {unit(f.measure)} <span className="font-normal text-fg-muted">(leave empty for no limit)</span>
        </label>
        <input id="pick-limit" inputMode="decimal" value={f.limit} onChange={(e) => setF({ ...f, limit: e.target.value.replace(/[^0-9.]/g, "") })} className="field w-32" />
      </div>
      {f.limit.trim() && (
        <fieldset>
          <legend className="label">Books over the limit</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {([["one-long", "One of the three may run long"], ["hard", "None: every book must fit"]] as const).map(([v, l]) => (
              <label key={v} className="flex min-h-12 cursor-pointer items-center gap-2 rounded-md border-[1.5px] border-line-strong bg-surface px-3 has-[:checked]:border-fg has-[:checked]:bg-page">
                <input type="radio" name="pick-rule" checked={f.rule === v} onChange={() => setF({ ...f, rule: v })} className="size-4 accent-fg" />
                <span>{l}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {act.error && <p role="alert" className="font-semibold">{act.error}</p>}
      <EditActions pending={act.pending} onCancel={() => setEditing(false)} />
    </form>
  );
}

function monthLabelOf(iso: string) {
  const [y, m] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, 1)).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
}

function DetailsForm({ auth, view, setView, onDone }: { auth: Auth; view: OrganizerView; setView: (v: OrganizerView) => void; onDone: () => void }) {
  const c = view.chapter;
  const kids = isKidsClub(c.audience);
  const sched = parseSchedule(c.schedule, c.meeting_time);
  const [f, setF] = useState({
    name: c.name,
    place: c.place ?? "",
    about: c.about ?? "",
    ages: c.ages ?? "",
    town: c.town ?? "",
    weekday: sched.weekday,
    time: sched.time,
    freq: sched.freq as string,
    criteria: c.criteria.join("\n"),
    format: c.format.join("\n"),
    founded: c.founded?.slice(0, 7) ?? "",
    slug: c.slug,
  });
  const [address, setAddress] = useState<AddressValue>({ address: view.address ?? "", lat: view.lat, lng: view.lng });
  const [noTime, setNoTime] = useState(Boolean(c.schedule) && !c.meeting_time);
  const [listed, setListed] = useState(view.listed);
  const [meets, setMeets] = useState<Meets>({ virtual: c.virtual, video: view.videoUrl ?? "", tz: c.time_zone ?? "" });
  const [openSignup, setOpenSignup] = useState(c.open_signup);
  const [timeFormat, setTimeFormat] = useState<"12h" | "24h">(c.time_format);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setF((x) => ({ ...x, [k]: k === "weekday" ? Number(e.target.value) : e.target.value }));
  const act = useAction(auth, setView);

  return (
      <form
        className="card mt-4 space-y-5 p-5"
        onSubmit={(e) => {
          e.preventDefault();
          const input: DetailsInput = {
            ...f,
            criteria: f.criteria.split("\n"),
            format: f.format.split("\n"),
            listed,
            open_signup: openSignup,
            time_format: timeFormat,
            ...meetsInput(meets),
            ...(meets.virtual ? { place: undefined } : {}),
            ...(meets.virtual ? {} : { address }),
            ...(noTime ? { noTime: true, weekday: undefined, time: undefined } : {}),
          };
          act.run(() => saveDetails(auth, input), onDone);
        }}
      >
        <div>
          <label htmlFor="n" className="label">Club name</label>
          <input id="n" value={f.name} onChange={set("name")} maxLength={80} className="field" />
        </div>
        <div>
          <label htmlFor="sl" className="label">Web address</label>
          <div className="flex items-center gap-1">
            <span className="shrink-0 text-fg-muted">{SITE.url.replace(/^https?:\/\//, "")}/c/</span>
            <input id="sl" value={f.slug} onChange={set("slug")} maxLength={60} autoCapitalize="none" spellCheck={false} className="field" />
          </div>
          <p className="mt-1 text-sm text-fg-muted">
            Old links keep working: they take people to the new address.{" "}
            {(() => {
              const suggested = clubAddress(f.name, meets.virtual || hidesWhere(c) ? null : f.town, meets.virtual);
              return suggested !== f.slug ? (
                <button type="button" className="link" onClick={() => setF((x) => ({ ...x, slug: suggested }))}>
                  Use {suggested}
                </button>
              ) : null;
            })()}
          </p>
        </div>
        <HowYouMeet value={meets} onChange={setMeets} />
        <div className="grid gap-5 sm:grid-cols-2">
          {!meets.virtual && (
          <div>
            <label htmlFor="p" className="label">Name of location <span className="font-normal text-fg-muted">(optional)</span></label>
            <input id="p" value={f.place} onChange={set("place")} maxLength={120} className="field" />
          </div>
          )}
          <div>
            <label htmlFor="t" className="label">City{meets.virtual && <span className="font-normal text-fg-muted"> (optional)</span>}</label>
            <input id="t" value={f.town} onChange={set("town")} maxLength={80} className="field" />
          </div>
        </div>
        {!meets.virtual && (
          <div>
            <label htmlFor="addr" className="label">Address</label>
            <AddressInput id="addr" value={address} onChange={setAddress} auth={auth} />
            <p className="mt-1 text-sm text-fg-muted">Only members see the address.</p>
          </div>
        )}
        <div className="grid gap-5 sm:grid-cols-2">
          {kids && (
            <div>
              <label htmlFor="ag" className="label">Kids&rsquo; ages</label>
              <input id="ag" value={f.ages} onChange={set("ages")} maxLength={40} className="field" />
            </div>
          )}
          <div>
            <label htmlFor="fd" className="label">Meeting since <span className="font-normal text-fg-muted">(optional)</span></label>
            <input id="fd" type="month" value={f.founded} onChange={set("founded")} max={todayISO().slice(0, 7)} className="field" />
          </div>
        </div>
        <div>
          <label htmlFor="ab" className="label">One line about the club</label>
          <input id="ab" value={f.about} onChange={set("about")} maxLength={280} className="field" />
        </div>
        <label className="flex cursor-pointer items-start gap-3">
          <input type="checkbox" checked={noTime} onChange={(e) => setNoTime(e.target.checked)} className="check mt-1" />
          <span>No set day or time</span>
        </label>
        <div className="grid gap-5 sm:grid-cols-3">
          {!noTime && <><div>
            <label htmlFor="wd" className="label">Day</label>
            <select id="wd" value={f.weekday} onChange={set("weekday")} className="field">
              {WEEKDAYS.map((w, i) => <option key={w} value={i}>{w}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="tm" className="label">Time</label>
            <input id="tm" type="time" value={f.time} onChange={set("time")} step={900} className="field" />
          </div></>}
          <div>
            <label htmlFor="fq" className="label">How often</label>
            <select id="fq" value={f.freq} onChange={set("freq")} className="field">
              {FREQUENCIES.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
            </select>
          </div>
        </div>
        <fieldset>
          <legend className="label">Show times as</legend>
          <div className="mt-1 flex flex-wrap gap-x-6 gap-y-2">
            <label className="flex cursor-pointer items-center gap-2">
              <input type="radio" name="tf" checked={timeFormat === "12h"} onChange={() => setTimeFormat("12h")} className="size-4 accent-fg" />
              12-hour (7:30 PM)
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input type="radio" name="tf" checked={timeFormat === "24h"} onChange={() => setTimeFormat("24h")} className="size-4 accent-fg" />
              24-hour (19:30)
            </label>
          </div>
        </fieldset>
        <div>
          <label htmlFor="cr" className="label">How you choose books <span className="font-normal text-fg-muted">(one per line)</span></label>
          <textarea id="cr" value={f.criteria} onChange={set("criteria")} rows={5} className="field" />
        </div>
        <div>
          <label htmlFor="fm" className="label">How a meeting runs <span className="font-normal text-fg-muted">(one step per line)</span></label>
          <textarea id="fm" value={f.format} onChange={set("format")} rows={5} className="field" />
        </div>
        <label className="flex cursor-pointer items-start gap-3">
          <input type="checkbox" checked={listed} onChange={(e) => setListed(e.target.checked)} className="check mt-1" />
          <span>
            <span className="font-semibold">Show our club on <Link href="/clubs" className="underline">What clubs are reading</Link></span>
            <span className="block text-sm text-fg-muted">
              Other clubs see your books, ratings and the questions they raised, and you see theirs. Your page stays public either way.
            </span>
            {listed && !view.shared && (
              <span className="mt-1 block text-sm text-fg-muted">
                Your club shows up there after its first meeting here that 3 or more people finish and rate. It keeps the
                site to real clubs, not people passing through.
              </span>
            )}
          </span>
        </label>
        <label className="flex cursor-pointer items-start gap-3">
          <input type="checkbox" checked={openSignup} onChange={(e) => setOpenSignup(e.target.checked)} className="check mt-1" />
          <span>
            <span className="font-semibold">Let anyone sign up with their email on our page</span>
            <span className="block text-sm text-fg-muted">
              For a club that&rsquo;s open to new people. You see the emails under Sign-ups and send each person an invite.
            </span>
          </span>
        </label>
        {act.error && <p role="alert" className="font-semibold">{act.error}</p>}
        <EditActions pending={act.pending} onCancel={onDone} saveLabel="Save changes" />
      </form>
  );
}

/** Emails people left on the club page. */
function Signups({ view }: { view: OrganizerView }) {
  const [copied, setCopied] = useState(false);
  const list = view.signups;
  return (
    <section className="mt-10" aria-labelledby="signups">
      <div className="flex items-center gap-2">
        <ListIcon size={28} />
        <h2 id="signups" className="text-heading">Sign-ups</h2>
        <span className="text-fg-muted">· {list.length}</span>
      </div>
      <div className="card mt-4 p-5">
        {list.length === 0 ? (
          <p className="text-fg-muted">No one yet. People who sign up on your club page show up here.</p>
        ) : (
          <>
            <ul>
              {list.map((s) => (
                <li key={s.email} className="flex flex-wrap justify-between gap-x-4 py-2">
                  <span>
                    {s.name ? <span className="font-semibold">{s.name} </span> : null}
                    <a href={`mailto:${s.email}`} className="link">{s.email}</a>
                  </span>
                  <span className="text-sm text-fg-muted">{formatDate(s.created_at.slice(0, 10), { year: false })}</span>
                </li>
              ))}
            </ul>
            <button
              type="button"
              className="btn-secondary mt-4"
              onClick={() => navigator.clipboard?.writeText(list.map((s) => s.email).join(", ")).then(() => setCopied(true))}
            >
              {copied ? "Copied" : "Copy all emails"}
            </button>
            <p className="mt-2 text-sm text-fg-muted">Paste them into an email with your invite link from Members above.</p>
          </>
        )}
      </div>
    </section>
  );
}

function Members({ auth, view, setView }: { auth: Auth; view: OrganizerView; setView: (v: OrganizerView) => void }) {
  const act = useAction(auth, setView);
  const c = view.chapter;
  const today = todayISO();
  const openMeeting = c.meetings.find((m) => m.date >= today && !m.book_title);
  const last = c.meetings[c.meetings.length - 1];
  const sched = parseSchedule(c.schedule, c.meeting_time);
  const weeks = FREQUENCIES.find((f) => f.id === sched.freq)?.weeks ?? 4;
  const defaultDate = last && last.date >= today ? addDays(last.date, weeks * 7) : nextOn(sched.weekday, 14);
  const [picking, setPicking] = useState<string | null>(null);
  const [date, setDate] = useState(defaultDate);
  const organizers = view.members.filter((m) => m.role === "organizer").length;

  return (
    <section className="mt-10" aria-labelledby="members">
      <div className="flex items-center gap-2">
        <ShareIcon size={28} />
        <h2 id="members" className="text-heading">Members and invites</h2>
      </div>

      <div className="card mt-4 space-y-5 p-5">
        <InvitePanel slug={auth.slug} code={view.inviteCode} clubName={c.name} />
        <fieldset>
          <legend className="label">Who can invite people</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {([
              ["organizers", "Only organizers"],
              ["members", "Any member"],
            ] as const).map(([v, l]) => (
              <label
                key={v}
                className="flex min-h-12 cursor-pointer items-center gap-2 rounded-md border-[1.5px] border-line-strong bg-surface px-3 has-[:checked]:border-fg has-[:checked]:bg-page"
              >
                <input
                  type="radio"
                  name="who"
                  checked={view.whoCanInvite === v}
                  onChange={() => act.run(() => setWhoCanInvite(auth, v))}
                  className="size-4 accent-fg"
                />
                <span>{l}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={view.invitePrompt}
            onChange={(e) => act.run(() => setInvitePrompt(auth, e.target.checked))}
            className="check mt-1"
          />
          <span>
            <span className="font-semibold">Encourage participants to invite people</span>
            <span className="block text-sm text-fg-muted">
              Shows the &ldquo;Invite someone&rdquo; card on the club page to {view.whoCanInvite === "members" ? "every member" : "organizers"}. Off for a club that wants to stay the size it is.
            </span>
          </span>
        </label>
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={view.spoilersOk}
            onChange={(e) => act.run(() => setSpoilersOk(auth, e.target.checked))}
            className="check mt-1"
          />
          <span>
            <span className="font-semibold">Come even if you didn&rsquo;t finish</span>
            <span className="block text-sm text-fg-muted">
              Says on your club page that everyone is welcome whether they finished the book or not, and that spoilers are allowed.
            </span>
          </span>
        </label>
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={c.open_join}
            onChange={(e) => act.run(() => setOpenJoin(auth, e.target.checked))}
            className="check mt-1"
          />
          <span>
            <span className="font-semibold">Take new members</span>
            <span className="block text-sm text-fg-muted">
              Anyone with a Read Upstream account can join from your club page, no invite link needed, and say they&rsquo;re coming
              to your next meeting. Your club is listed under Taking new members on the{" "}
              <Link href="/clubs#taking-members" className="underline">Book Clubs</Link> page{view.listed ? "" : " once it's shown there"}.
            </span>
          </span>
        </label>
        {isKidsClub(c.audience) && (
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={Boolean(c.shows_where)}
              onChange={(e) => act.run(() => setShowsWhere(auth, e.target.checked))}
              className="check mt-1"
            />
            <span>
              <span className="font-semibold">Show visitors your city and meeting months</span>
              <span className="block text-sm text-fg-muted">
                Off, only members see where and when you meet. On, your city and the month of each meeting show on your club
                page and the Book Clubs page. The address, day and time are for members either way.
              </span>
            </span>
          </label>
        )}
        {view.featured && (
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={view.bannerOn}
              onChange={(e) => act.run(() => setBannerOn(auth, e.target.checked))}
              className="check mt-1"
            />
            <span>
              <span className="font-semibold">Announcement bar on every page</span>
              <span className="block text-sm text-fg-muted">
                The bar under the site&rsquo;s menu announcing your next meeting and its book{c.open_join ? ", with a sign-up link" : ""}. Changes show within a few minutes.
              </span>
            </span>
          </label>
        )}
        <p className="text-sm text-fg-muted">
          Link shared too widely?{" "}
          <button type="button" onClick={() => act.run(() => resetInviteLink(auth))} className="link">
            Make a new invite link
          </button>
          . The old one stops working; members stay members.
        </p>
      </div>

      <div className="card mt-4 p-5">
        <h3 className="text-subheading">
          {view.members.length} {view.members.length === 1 ? "member" : "members"}
        </h3>
        {view.members.length === 0 ? (
          <p className="mt-2 text-fg-muted">Nobody has joined with an account yet. Send the invite link above.</p>
        ) : (
          <ul className="mt-3">
            {view.members.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5">
                <span className="min-w-0 flex-1 font-semibold">
                  {m.name}
                  {view.me?.id === m.id ? <span className="font-normal text-fg-muted"> (you)</span> : null}
                </span>
                <span className="text-sm text-fg-muted">{m.role === "organizer" ? "Organizer" : "Member"}</span>
                {m.role === "member" ? (
                  <button type="button" onClick={() => act.run(() => setRole(auth, m.id, "organizer"))} className="link text-sm">
                    Make organizer
                  </button>
                ) : organizers > 1 ? (
                  <button type="button" onClick={() => act.run(() => setRole(auth, m.id, "member"))} className="link text-sm">
                    Make member
                  </button>
                ) : null}
                {(m.role === "member" || organizers > 1) && view.me?.id !== m.id && (
                  <button type="button" onClick={() => act.run(() => removeMemberAction(auth, m.id))} className="link text-sm">
                    Remove
                  </button>
                )}
                {/* Handing the club over: once someone else is an organizer, you can leave (Jordan, 12 Dec). */}
                {view.me?.id === m.id && organizers > 1 && (
                  <span className="text-sm">
                    <LeaveClub slug={auth.slug} clubName={c.name} />
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div id="picking" className="card mt-4 scroll-mt-24 p-5">
        <h3 className="text-subheading">Proposed books</h3>
        <fieldset className="mt-3">
          <legend className="label">How the next book is picked</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {([
              ["organizer", "Organizer picks"],
              ["vote", "Members vote, organizer confirms"],
              ["group", "We discuss and decide as a group"],
              ["turns", "Weighted representation voting"],
              ["wheel", "Spin the wheel"],
            ] as const).map(([v, l]) => (
              <label
                key={v}
                className="flex min-h-12 cursor-pointer items-center gap-2 rounded-md border-[1.5px] border-line-strong bg-surface px-3 has-[:checked]:border-fg has-[:checked]:bg-page"
              >
                <input
                  type="radio"
                  name="picking"
                  checked={view.bookPicking === v}
                  onChange={() => act.run(() => setBookPicking(auth, v))}
                  className="size-4 accent-fg"
                />
                <span>{l}</span>
                {v === "turns" && <WeightedVotingTip />}
              </label>
            ))}
          </div>
        </fieldset>
        {view.bookPicking === "turns" && <PickRulesPanel auth={auth} view={view} setView={setView} />}
        {view.bookPicking === "wheel" && (
          <p className="mt-2 text-sm text-fg-muted">
            Members at the meeting who haven&rsquo;t picked yet go on the wheel, and whoever it lands on chooses the next book. Once
            everyone has had a turn, everyone goes back on. Spin it on the{" "}
            <Link href={`/c/${auth.slug}/pick`} className="link">book pick page</Link>.
          </p>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <label htmlFor="cap" className="label mb-0">Open proposals per member</label>
          <select
            id="cap"
            value={view.proposalCap ?? "none"}
            onChange={(e) => act.run(() => setProposalCap(auth, e.target.value === "none" ? null : Number(e.target.value)))}
            className="field w-auto"
          >
            <option value="none">No limit</option>
            {[1, 2, 3, 5, 10].map((n) => (
              <option key={n} value={n}>{n === 1 ? "One only" : `Up to ${n}`}</option>
            ))}
          </select>
        </div>
        <p className="mt-1 text-sm text-fg-muted">A member at the limit withdraws one of theirs before proposing another.</p>
        <p className="mt-1 text-sm text-fg-muted">
          {view.bookPicking === "turns"
            ? "Members' ideas for the proposer to choose from. The book pick's winner becomes the next book."
            : view.bookPicking === "wheel"
            ? "Members' ideas for whoever the wheel lands on. Their choice becomes the next book."
            : openMeeting
            ? `“Make it the next book” sets the book for No. ${openMeeting.number}${isUndated(openMeeting.date) ? " (date to be decided)" : ` on ${formatDate(openMeeting.date)}`}.`
            : "Every meeting on the list has a book, so “Make it the next book” adds a new meeting."}
        </p>
        <div className="mt-4">
          <ProposalList
            proposals={view.bookPicking === "vote" ? [...view.proposals].sort((a, b) => b.voter_ids.length - a.voter_ids.length) : view.proposals}
            canRemove={() => false}
            onRemove={() => {}}
            extra={(p) =>
              picking === p.id && !openMeeting ? (
                <span className="flex flex-wrap items-center gap-2">
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    aria-label="Meeting date"
                    className="field min-h-10 w-auto py-1"
                  />
                  <button type="button" disabled={act.pending} onClick={() => act.run(() => pickProposal(auth, p.id, date), () => setPicking(null))} className="btn-primary min-h-10 px-3 text-sm">
                    Add meeting
                  </button>
                  <button type="button" disabled={act.pending} onClick={() => act.run(() => pickProposal(auth, p.id, ""), () => setPicking(null))} className="btn-secondary btn-sm">
                    No date yet
                  </button>
                  <button type="button" onClick={() => setPicking(null)} className="link text-sm">Cancel</button>
                </span>
              ) : (
                <>
                  {view.bookPicking === "vote" && (
                    <span className="text-sm font-semibold">
                      {p.voter_ids.length} {p.voter_ids.length === 1 ? "vote" : "votes"}
                    </span>
                  )}
                  {/* Clubs that take turns pick by the vote on the book pick page; nobody overrides it (Jordan, 12 Dec). */}
                  {view.bookPicking !== "turns" && view.bookPicking !== "wheel" && (
                    <button
                      type="button"
                      disabled={act.pending}
                      onClick={() => (openMeeting ? act.run(() => pickProposal(auth, p.id)) : setPicking(p.id))}
                      className="btn-primary min-h-10 px-3 text-sm"
                    >
                      Make it the next book
                    </button>
                  )}
                  <button type="button" onClick={() => act.run(() => dismissProposal(auth, p.id))} className="link text-sm">
                    Remove
                  </button>
                </>
              )
            }
          />
        </div>
      </div>
      {act.error && <p role="alert" className="mt-3 font-semibold">{act.error}</p>}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Clubs that already meet: paste in past books, bring members over.
// ---------------------------------------------------------------------------

type HistoryDraft = { text: string; newestFirst: boolean; total: string };

const HISTORY_EXAMPLE = `e.g.
Endurance by Alfred Lansing, June 2018
Unbroken by Laura Hillenbrand, July 2018 (4.5)
East of Eden - John Steinbeck - 9/15/2018`;

function HistoryStep({
  view,
  draft,
  setDraft,
}: {
  view: OrganizerView;
  draft: HistoryDraft;
  setDraft: (d: HistoryDraft) => void;
}) {
  const c = view.chapter;
  const today = todayISO();
  const parsed = useMemo(() => parseHistory(draft.text, { newestFirst: draft.newestFirst }), [draft.text, draft.newestFirst]);
  const placed = useMemo(() => placeDates(parsed.rows, c.founded, addDays(today, -1)), [parsed.rows, c.founded, today]);
  const n = parsed.rows.length;
  const total = Number(draft.total);
  const start = draft.total && total >= n ? total - n + 1 : 1;
  const anyDates = parsed.rows.some((r) => r.date);
  const already = c.meetings.filter((m) => m.imported).length;

  return (
    <>
      <p>
        Paste the books you&rsquo;ve read together, one per line. Copy the rows straight out of a spreadsheet, or type them
        like the example. Dates, authors and your own ratings are optional; we find the covers.
      </p>
      {already > 0 && (
        <p className="card border-accent p-3 text-sm">
          You already brought in {already} {already === 1 ? "book" : "books"}. Saving a new list replaces them.
        </p>
      )}
      <div>
        <label htmlFor="hist" className="label">Your books</label>
        <textarea
          id="hist"
          value={draft.text}
          onChange={(e) => setDraft({ ...draft, text: e.target.value })}
          rows={8}
          placeholder={HISTORY_EXAMPLE}
          className="field font-mono text-sm"
          spellCheck={false}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="total" className="label">
            Meetings so far <span className="font-normal text-fg-muted">(optional)</span>
          </label>
          <input
            id="total"
            type="number"
            inputMode="numeric"
            min={n || 1}
            max={5000}
            value={draft.total}
            onChange={(e) => setDraft({ ...draft, total: e.target.value })}
            placeholder={`e.g. ${n || 74}`}
            className="field sm:max-w-40"
          />
          <p className="mt-1 text-sm text-fg-muted">If your list is missing early books, we&rsquo;ll number from your real count.</p>
        </div>
        {n > 1 && !anyDates && (
          <label className="flex cursor-pointer items-start gap-3 self-center">
            <input
              type="checkbox"
              checked={draft.newestFirst}
              onChange={(e) => setDraft({ ...draft, newestFirst: e.target.checked })}
              className="check mt-1"
            />
            <span>My list starts with the most recent book</span>
          </label>
        )}
      </div>

      {n > 0 && (
        <section className="card p-4" aria-labelledby="hist-preview">
          <h2 id="hist-preview" className="text-subheading">
            {n} {n === 1 ? "book" : "books"}, No. {start} to No. {start + n - 1}
          </h2>
          <p className="text-sm text-fg-muted">
            Oldest first{parsed.reversed ? " (we flipped your list)" : ""}.
            {parsed.skipped ? ` ${parsed.skipped} ${parsed.skipped === 1 ? "line" : "lines"} skipped.` : ""} Check a few, then save.
          </p>
          <ol className="mt-3 max-h-80 overflow-y-auto">
            {parsed.rows.map((r, i) => {
              const label = meetingDateLabel({ date: placed[i].date, date_precision: placed[i].precision }, { weekday: false });
              const future = r.date !== null && r.date >= today;
              return (
                <li key={i} className="flex items-baseline gap-3 py-2 text-sm">
                  <span className="w-12 shrink-0 text-fg-muted">No. {start + i}</span>
                  <span className="min-w-0 flex-1">
                    <span className="serif text-base">{r.title}</span>
                    {r.author ? <span className="text-fg-muted"> · {r.author}</span> : null}
                    {future ? <span className="block font-semibold">Date hasn&rsquo;t happened yet. Add it as your next meeting instead.</span> : null}
                  </span>
                  <span className="shrink-0 text-fg-muted">{label || "No date"}</span>
                  {r.rating ? <span className="w-10 shrink-0 text-right font-semibold">{r.rating}★</span> : <span className="w-10 shrink-0" />}
                </li>
              );
            })}
          </ol>
        </section>
      )}
      <p className="text-sm text-fg-muted">
        No list handy? Skip this. You can paste it later from Edit club, or add meetings one at a time.
      </p>
    </>
  );
}

function BringMembersStep({ auth, view }: { auth: Auth; view: OrganizerView }) {
  const origin = useOrigin();
  const inviteUrl = `${origin}/c/${view.chapter.slug}/join?i=${encodeURIComponent(view.inviteCode)}`;
  return (
    <>
      <p className="text-base">
        Your club&rsquo;s page is live. Send this link to your group text or email, or show the QR code at your next meeting.
      </p>
      <div className="card p-5">
        <p className="label">Your members&rsquo; invite link</p>
        <p className="serif mt-1 break-all text-subheading">{inviteUrl.replace(/^https?:\/\//, "")}</p>
        <CopyShare url={inviteUrl} shareLabel="Send to members" copyLabel="Copy invite link" className="mt-4" />
      </div>
      <div className="card p-5">
        <InvitePanel slug={auth.slug} code={view.inviteCode} clubName={view.chapter.name} />
      </div>
      <OnYourAccount view={view} />
    </>
  );
}

// ---------------------------------------------------------------------------
// Reading mix and the switch-up picks.
// ---------------------------------------------------------------------------

function MixSection({ auth, view, setView }: { auth: Auth; view: OrganizerView; setView: (v: OrganizerView) => void }) {
  const act = useAction(auth, setView);
  const initial = view.mix ?? defaultMix(isKidsClub(view.chapter.audience));
  const [editing, setEditing] = useState(!view.mix);
  const [shares, setShares] = useState<Record<string, number>>(initial.targets);
  const sum = Object.values(shares).reduce<number>((a, b) => a + (b ?? 0), 0);
  const rep = view.report;
  const toggle = (key: string, on: boolean) =>
    setShares((s) => {
      const n = { ...s };
      if (on) n[key] = 10;
      else delete n[key];
      return n;
    });
  const row = (key: string, label: string, whole = false) => {
    const v = shares[key];
    const on = v != null;
    return (
      <li key={key} className="flex min-h-11 items-center gap-2">
        <input id={`mix-${key}`} type="checkbox" className="check" checked={on} onChange={(e) => toggle(key, e.target.checked)} />
        <label htmlFor={`mix-${key}`} className={`flex-1 ${whole ? "font-semibold" : ""}`}>{label}</label>
        {on && (
          <span className="flex items-center gap-1">
            <input
              type="number"
              inputMode="numeric"
              min={5}
              max={100}
              step={5}
              value={v}
              aria-label={`${label} share`}
              onChange={(e) => setShares((s) => ({ ...s, [key]: Number(e.target.value) }))}
              className="field w-20 py-1"
            />
            <span aria-hidden="true">%</span>
          </span>
        )}
      </li>
    );
  };

  return (
    <section className="mt-10" aria-labelledby="mix">
      <div className="flex items-center gap-2">
        <ShelfIcon size={28} />
        <h2 id="mix" className="text-heading">Switch it up</h2>
      </div>
      <p className="mt-1 text-fg-muted">
        Choose the kinds of books your club wants and the share of each over time. Pick a whole type, or open it and pick
        the same category tags the rest of the site uses. After each meeting members get up to 20 new picks for whatever you&rsquo;ve read least of.
      </p>

      <div className="card mt-4 p-5">
        {editing ? (
          <>
            <div>
              {GENRES.map((g) => {
                const tags = TAGS.filter((t) => t.genre === g.code);
                const chosen = [g.code, ...tags.map((t) => t.id)].filter((k) => shares[k] != null).length;
                return (
                  <details key={g.code} className="group py-1" open={chosen > 0 || undefined}>
                    <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 font-semibold">
                      <span className="flex items-center gap-2">
                        <GenreIcon code={g.code} className="size-5 shrink-0" />
                        {g.label}
                        {chosen > 0 && <span className="ml-2 text-sm font-normal text-fg-muted">{chosen} chosen</span>}
                      </span>
                      <span aria-hidden="true" className="text-fg-muted transition-transform group-open:rotate-90">›</span>
                    </summary>
                    <ul className="mb-2 grid gap-x-6 pl-1 sm:grid-cols-2">
                      {row(g.code, `All ${g.label.toLowerCase()}`, true)}
                      {tags.map((t) => row(t.id, t.label))}
                    </ul>
                  </details>
                );
              })}
            </div>
            <p className={`mt-3 text-sm ${sum === 100 ? "text-fg-muted" : "font-semibold"}`}>
              Total: {sum}%{sum === 100 ? "" : " (needs to be 100%)"}
            </p>
            {act.error && <p role="alert" className="mt-2 font-semibold">{act.error}</p>}
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                disabled={act.pending || sum !== 100}
                onClick={() => act.run(() => setMix(auth, { targets: shares }), () => setEditing(false))}
                className="btn-primary"
              >
                {act.pending ? "Saving…" : "Save the mix"}
              </button>
              {view.mix && (
                <button type="button" onClick={() => setEditing(false)} className="btn-secondary">Cancel</button>
              )}
            </div>
          </>
        ) : (
          <>
            <ul className="space-y-1">
              {Object.entries(view.mix?.targets ?? {}).map(([code, t]) => (
                <li key={code} className="flex justify-between gap-3">
                  <span>{mixLabel(code)}</span>
                  <span className="text-fg-muted">
                    {t}% target{rep.window ? ` · ${rep.counts[code] ?? 0} of last ${rep.window}` : ""}
                  </span>
                </li>
              ))}
            </ul>
            {rep.unknown > 0 && (
              <p className="mt-2 text-xs text-fg-muted">
                {rep.unknown} recent {rep.unknown === 1 ? "book isn't" : "books aren't"} tagged yet, so {rep.unknown === 1 ? "it isn't" : "they aren't"} counted.
              </p>
            )}
            <button type="button" onClick={() => setEditing(true)} className="link mt-3 text-sm">Change the mix</button>
          </>
        )}
      </div>

      {view.mix && !view.listed && (
        <p className="card mt-4 p-5">Switch-up picks show on the club page for clubs listed on What clubs are reading. Turn listing on under Details to get them.</p>
      )}
    </section>
  );
}
