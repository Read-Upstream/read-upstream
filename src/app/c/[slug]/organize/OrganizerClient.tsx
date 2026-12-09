"use client";

import { useEffect, useMemo, useState, useSyncExternalStore, useTransition } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import {
  deleteMeetingAction,
  dismissProposal,
  pickProposal,
  removeMemberAction,
  resetInviteLink,
  saveDetails,
  saveMeetingAction,
  setRole,
  setWhoCanInvite,
  type DetailsInput,
} from "@/app/club-actions";
import { InvitePanel, ProposalList } from "../MemberArea";
import type { OrganizerData as OrganizerView } from "@/lib/organizer";
import type { Meeting } from "@/lib/types";
import {
  AUDIENCE_LABEL,
  CRITERIA_SUGGESTIONS,
  FREQUENCIES,
  WEEKDAYS,
  isKidsClub,
  parseTime,
} from "@/lib/clubs";
import { addDays, formatDate, todayISO } from "@/lib/dates";
import { organizerUrl, rememberKey } from "@/lib/organizer-key";
import { SITE } from "@/lib/site";
import { BookPicker, type PickedBook } from "@/components/BookPicker";
import { Cover } from "@/components/Cover";
import { CopyShare } from "@/components/CopyShare";
import { AudienceIcon, CalendarIcon, KeyIcon, RecordIcon, ShareIcon, ShelfIcon } from "@/components/ClubIcons";

type Props = { slug: string; orgKey: string; initial: OrganizerView; startInSetup: boolean };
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

export function OrganizerClient({ slug, orgKey, initial, startInSetup }: Props) {
  const [view, setView] = useState(initial);
  const [mode, setMode] = useState<"setup" | "dashboard">(startInSetup ? "setup" : "dashboard");
  const auth = useMemo(() => ({ slug, key: orgKey }), [slug, orgKey]);

  useEffect(() => {
    if (!orgKey) return;
    rememberKey(slug, orgKey);
    // Keep the key out of the address bar once it's saved on this phone.
    window.history.replaceState(null, "", `/c/${slug}/organize`);
  }, [slug, orgKey]);

  return mode === "setup" ? (
    <Setup auth={auth} view={view} setView={setView} onDone={() => setMode("dashboard")} />
  ) : (
    <Dashboard auth={auth} view={view} setView={setView} />
  );
}

// ---------------------------------------------------------------------------
// Setup: the follow-up step right after someone starts a club.
// ---------------------------------------------------------------------------

const STEPS = ["Name and place", "When you meet", "How you choose books", "First book", "Share"];

function Setup({
  auth,
  view,
  setView,
  onDone,
}: {
  auth: Auth;
  view: OrganizerView;
  setView: (v: OrganizerView) => void;
  onDone: () => void;
}) {
  const c = view.chapter;
  const kids = isKidsClub(c.audience);
  const [step, setStep] = useState(0);
  const act = useAction(auth, setView);

  // Step 1
  const [name, setName] = useState(c.name);
  const [place, setPlace] = useState(c.place ?? "");
  const [about, setAbout] = useState(c.about ?? "");
  const [ages, setAges] = useState(c.ages ?? "");
  // Step 2
  const sched = parseSchedule(c.schedule, c.meeting_time);
  const [weekday, setWeekday] = useState(c.schedule ? sched.weekday : kids ? 6 : 4);
  const [time, setTime] = useState(c.schedule ? sched.time : kids ? "10:00" : "19:30");
  const [freq, setFreq] = useState<string>(sched.freq);
  const first = c.meetings.find((m) => m.number === 1);
  const [date, setDate] = useState(first?.date ?? nextOn(weekday, 21));
  const [dateTouched, setDateTouched] = useState(Boolean(first));
  // Step 3
  const suggestions = CRITERIA_SUGGESTIONS[c.audience];
  const [criteria, setCriteria] = useState<string[]>(c.criteria);
  const [custom, setCustom] = useState("");
  // Step 4
  const [book, setBook] = useState<PickedBook | null>(
    first?.book_title ? { title: first.book_title, author: first.book_author ?? "" } : null,
  );

  const next = () => setStep((s) => Math.min(s + 1, STEPS.length - 1));

  function save() {
    if (step === 0) act.run(() => saveDetails(auth, { name, place, about, ages }), next);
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

  const placeHint = kids ? "Our living room, or the library story room" : "Our living room, or the library’s meeting room";

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:py-12">
      <div className="flex items-center gap-3">
        <AudienceIcon audience={c.audience} size={44} />
        <div>
          <p className="eyebrow">Your club is ready · {AUDIENCE_LABEL[c.audience]}</p>
          <p className="serif text-xl leading-tight">{view.chapter.name}</p>
        </div>
      </div>

      <ol className="mt-6 flex gap-1.5" aria-label="Setup steps">
        {STEPS.map((s, i) => (
          <li key={s} className="flex-1">
            <span className={`block h-1.5 rounded-full ${i <= step ? "bg-salmon" : "bg-rule"}`} />
            <span className="sr-only">
              {s}
              {i === step ? " (current)" : ""}
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-2 text-sm text-muted">
        Step {step + 1} of {STEPS.length}
      </p>

      <h1 className="mt-4 text-3xl sm:text-4xl">{STEPS[step]}</h1>

      <div className="mt-6 space-y-5">
        {step === 0 && (
          <>
            <div>
              <label htmlFor="name" className="label">Club name</label>
              <input id="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} className="field" />
              <p className="mt-1 text-sm text-muted">We suggested one. Make it yours, or keep it plain.</p>
            </div>
            <div>
              <label htmlFor="place" className="label">Where you meet</label>
              <input id="place" value={place} onChange={(e) => setPlace(e.target.value)} placeholder={placeHint} maxLength={120} className="field" />
              <p className="mt-1 text-sm text-muted">
                This shows on your public page. If you meet at home, don&rsquo;t put the street address here; share it with
                members directly.
              </p>
            </div>
            {kids && (
              <div>
                <label htmlFor="ages" className="label">Kids&rsquo; ages</label>
                <input id="ages" value={ages} onChange={(e) => setAges(e.target.value)} placeholder="Ages 8 to 12" maxLength={40} className="field sm:max-w-xs" />
              </div>
            )}
            <div>
              <label htmlFor="about" className="label">One line about the club <span className="font-normal text-muted">(optional)</span></label>
              <input
                id="about"
                value={about}
                onChange={(e) => setAbout(e.target.value)}
                placeholder={kids ? "Neighborhood kids reading the classics together" : "A few friends reading books worth arguing about"}
                maxLength={280}
                className="field"
              />
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <fieldset>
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
                    className={`min-h-12 rounded-md border-[1.5px] text-sm font-semibold ${weekday === i ? "border-ink bg-ink text-paper" : "border-stream bg-card"}`}
                  >
                    <span aria-hidden="true">{w.slice(0, 3)}</span>
                    <span className="sr-only">{w}</span>
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="time" className="label">Time</label>
                <input id="time" type="time" value={time} onChange={(e) => setTime(e.target.value)} step={900} className="field" />
              </div>
              <div>
                <label htmlFor="freq" className="label">How often</label>
                <select id="freq" value={freq} onChange={(e) => setFreq(e.target.value)} className="field">
                  {FREQUENCIES.map((f) => (
                    <option key={f.id} value={f.id}>{f.label}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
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
              <p className="mt-1 text-sm text-muted">
                {date && weekdayOf(date) !== weekday
                  ? `Heads up: that's a ${WEEKDAYS[weekdayOf(date)].slice(0, -1)}.`
                  : "Three to four weeks out gives everyone time to read."}
              </p>
            </div>
          </>
        )}

        {step === 2 && (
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
                    <label className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-md border-[1.5px] px-3 py-2 ${on ? "border-ink bg-card" : "border-rule"}`}>
                      <input
                        type="checkbox"
                        checked={on}
                        onChange={() => setCriteria((cs) => (on ? cs.filter((x) => x !== s) : [...cs, s]))}
                        className="size-5 shrink-0 accent-ink"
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

        {step === 3 && (
          <>
            <p>
              For No. 1 on {formatDate(date)}. Books that many trusted lists agree on are a safe first pick.
            </p>
            <BookPicker forKids={kids} value={book} onPick={setBook} />
          </>
        )}

        {step === 4 && <ShareStep auth={auth} view={view} />}
      </div>

      {act.error && <p role="alert" className="mt-4 font-semibold">{act.error}</p>}

      <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-rule pt-6">
        {step < 4 ? (
          <>
            <button type="button" onClick={save} disabled={act.pending} className="btn-primary px-8">
              {act.pending ? "Saving…" : step === 3 && !book ? "We’ll choose at the first meeting" : "Save and continue"}
            </button>
            {step > 0 && (
              <button type="button" onClick={() => setStep((s) => s - 1)} className="font-semibold underline">
                Back
              </button>
            )}
          </>
        ) : (
          <>
            <Link href={`/c/${view.chapter.slug}`} className="btn-primary">See your club page</Link>
            <button type="button" onClick={onDone} className="btn-secondary">Go to organizer tools</button>
          </>
        )}
      </div>
    </div>
  );
}

function OrganizerLinkCard({ auth, view }: { auth: Auth; view: OrganizerView }) {
  const origin = useOrigin();
  const url = organizerUrl(origin, auth.slug, auth.key);
  const mail = `mailto:${view.email ?? ""}?subject=${encodeURIComponent(`Organizer link for ${view.chapter.name}`)}&body=${encodeURIComponent(
    `Keep this private. It opens the organizer tools for ${view.chapter.name} on Read Upstream:\n\n${url}\n`,
  )}`;
  return (
    <section className="card border-ink p-5" aria-labelledby="orgkey">
      <div className="flex items-start gap-3">
        <KeyIcon size={36} />
        <div className="min-w-0 flex-1">
          <h2 id="orgkey" className="text-xl">Save your private organizer link</h2>
          <p className="mt-1 text-sm">
            It&rsquo;s the only way back into these tools from another phone or computer. This phone remembers it. Don&rsquo;t
            share it with members; send them the club page instead.
          </p>
          <p className="mt-3 rounded-md border border-rule bg-paper px-3 py-2 font-mono text-xs break-all">{url}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <CopyShare url={url} copyLabel="Copy organizer link" shareLabel="Save it" title="Organizer link" />
            <a href={mail} className="btn-secondary">Email it to myself</a>
          </div>
        </div>
      </div>
    </section>
  );
}

function inviteText(view: OrganizerView, url: string) {
  const c = view.chapter;
  const next = c.meetings.find((m) => m.date >= todayISO());
  const when = next ? ` Next up: ${next.book_title ? `${next.book_title}, ` : ""}${formatDate(next.date)}${c.meeting_time ? ` at ${c.meeting_time}` : ""}.` : "";
  return `Join our book club, ${c.name}.${when} Everything's here: ${url}`;
}

function ShareStep({ auth, view }: { auth: Auth; view: OrganizerView }) {
  const origin = useOrigin();
  const url = `${origin}/c/${view.chapter.slug}`;
  return (
    <>
      <p className="text-lg">
        Your club page is live. Send it to the three or four people you have in mind. That&rsquo;s the whole invitation.
      </p>
      <div className="card p-5">
        <p className="label">Your club page</p>
        <p className="serif text-xl break-all">{url.replace(/^https?:\/\//, "")}</p>
        <p className="mt-3 rounded-md bg-paper px-3 py-2 text-sm">{inviteText(view, url)}</p>
        <CopyShare url={url} text={inviteText(view, url)} title={view.chapter.name} shareLabel="Invite people" className="mt-4" />
      </div>
      {auth.key ? <OrganizerLinkCard auth={auth} view={view} /> : null}
      {!view.me && (
        <p className="text-sm">
          Want to sign in from anywhere instead?{" "}
          <Link href={`/signup?next=/c/${auth.slug}/organize`} className="font-semibold underline">Create an account</Link> and this
          club is tied to it.
        </p>
      )}
    </>
  );
}

// ---------------------------------------------------------------------------
// Dashboard: everything an organizer does after setup.
// ---------------------------------------------------------------------------

function Dashboard({ auth, view, setView }: { auth: Auth; view: OrganizerView; setView: (v: OrganizerView) => void }) {
  const c = view.chapter;
  const origin = useOrigin();
  const url = `${origin}/c/${c.slug}`;
  const today = todayISO();
  const upcoming = c.meetings.filter((m) => m.date >= today);
  const past = c.meetings.filter((m) => m.date < today).reverse();
  const tonight = upcoming[0]?.date === today ? upcoming[0] : null;
  const recordable = tonight ?? past[0] ?? upcoming[0] ?? null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:py-12">
      <p className="eyebrow">Organizer tools</p>
      <div className="mt-1 flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-3xl leading-tight sm:text-4xl">{c.name}</h1>
        <Link href={`/c/${c.slug}`} className="font-semibold underline">View club page</Link>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <section className="card p-5" aria-labelledby="invite">
          <div className="flex items-center gap-2">
            <ShareIcon size={28} />
            <h2 id="invite" className="text-xl">Share the club page</h2>
          </div>
          <p className="mt-2 text-sm">{inviteText(view, url)}</p>
          <CopyShare url={url} text={inviteText(view, url)} title={c.name} shareLabel="Share" className="mt-4" />
          <p className="mt-3 text-xs text-muted">Anyone can see this page. To let people join and propose books, send the invite link under Members and invites.</p>
        </section>
        {recordable && <RecordCard auth={auth} view={view} m={recordable} tonight={Boolean(tonight)} />}
        {view.next && (
          <section className="card p-5 sm:col-span-2" aria-labelledby="nextm">
            <h2 id="nextm" className="text-xl">Next meeting: No. {view.next.number}</h2>
            <p className="mt-2">
              {view.next.yes === 0 ? "No RSVPs yet." : `${view.next.yes} coming${view.next.people > view.next.yes ? ` (${view.next.people} people in all)` : ""}`}
              {view.next.maybe > 0 ? ` · ${view.next.maybe} maybe` : ""}
              {view.next.host ? ` · hosted by ${view.next.host}` : ""}
            </p>
            {view.next.missing.length > 0 && <p className="mt-1 text-sm font-semibold">Still needs {view.next.missing.join(", ")}.</p>}
            <Link href={`/c/${c.slug}/m/${view.next.number}`} className="btn-secondary mt-4">
              {view.me ? "RSVPs, host and questions" : "Open the meeting page"}
            </Link>
            {!view.me && <p className="mt-2 text-xs text-muted">Sign in to set the host and see who&rsquo;s coming.</p>}
          </section>
        )}
      </div>

      <Meetings auth={auth} view={view} setView={setView} />
      <Members auth={auth} view={view} setView={setView} />
      <Details auth={auth} view={view} setView={setView} />

      <div className="mt-10 space-y-4">
        {view.me ? (
          <p className="text-sm text-muted">
            Signed in as {view.me.name}. You can open these tools from any device by signing in.
          </p>
        ) : (
          <p className="text-sm">
            <Link href={`/signup?next=/c/${auth.slug}/organize`} className="font-semibold underline">Create an account</Link> to open
            these tools from any device without the private link.
          </p>
        )}
        {auth.key ? <OrganizerLinkCard auth={auth} view={view} /> : null}
      </div>
    </div>
  );
}

function RecordCard({ auth, view, m, tonight }: { auth: Auth; view: OrganizerView; m: Meeting; tonight: boolean }) {
  const origin = useOrigin();
  const url = `${origin}/c/${auth.slug}/m/${m.number}/record?k=${encodeURIComponent(view.recordKey)}`;
  const [qr, setQr] = useState<string | null>(null);
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!show) return;
    QRCode.toDataURL(url, { margin: 1, width: 320, color: { dark: "#1E2E3A", light: "#FFFDF8" } })
      .then(setQr)
      .catch(() => setQr(null));
  }, [show, url]);

  return (
    <section className="card p-5" aria-labelledby="rec">
      <div className="flex items-center gap-2">
        <RecordIcon size={28} />
        <h2 id="rec" className="text-xl">{tonight ? "Today’s record" : `Record for No. ${m.number}`}</h2>
      </div>
      <p className="mt-2 text-sm">
        At the end of the meeting, everyone opens this on their phone. Record code:{" "}
        <span className="font-mono font-semibold">{view.recordKey}</span>
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={() => setShow((s) => !s)} className="btn-primary">
          {show ? "Hide QR code" : "Show QR code"}
        </button>
        <CopyShare url={url} copyLabel="Copy link" shareLabel="Send" title="Meeting record" className="contents" />
      </div>
      {show && qr && (
        <img src={qr} alt="QR code that opens the meeting record" width={240} height={240} className="mx-auto mt-4 rounded-md" />
      )}
    </section>
  );
}

function Meetings({ auth, view, setView }: { auth: Auth; view: OrganizerView; setView: (v: OrganizerView) => void }) {
  const c = view.chapter;
  const [editing, setEditing] = useState<number | null>(null);
  const last = c.meetings[c.meetings.length - 1];
  const sched = parseSchedule(c.schedule, c.meeting_time);
  const weeks = FREQUENCIES.find((f) => f.id === sched.freq)?.weeks ?? 4;
  const newNumber = (last?.number ?? 0) + 1;
  const newDate = last && last.date >= todayISO() ? addDays(last.date, weeks * 7) : nextOn(sched.weekday, 14);

  return (
    <section className="mt-10" aria-labelledby="meetings">
      <div className="flex items-center gap-2">
        <CalendarIcon size={28} />
        <h2 id="meetings" className="text-2xl">Meetings and books</h2>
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
                book={m.book_title ? { title: m.book_title, author: m.book_author ?? "" } : null}
                canDelete={m.number === last?.number && m.date >= todayISO() && !m.notes && !m.results.members_rated}
                onClose={() => setEditing(null)}
              />
            ) : (
              <div className="flex items-center gap-4">
                <Cover src={m.book_cover_url} title={m.book_title ?? "To be chosen"} author={m.book_author} className="w-12 text-[6px]" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-muted">
                    No. {m.number} · {formatDate(m.date)}
                    {m.date < todayISO() ? " · past" : ""}
                  </p>
                  <p className="serif text-lg leading-tight">{m.book_title ?? "Book to be chosen"}</p>
                  {m.book_author && <p className="text-sm text-muted">{m.book_author}</p>}
                </div>
                <button type="button" onClick={() => setEditing(m.number)} className="btn-secondary min-h-10 px-3 text-sm">
                  Edit
                </button>
              </div>
            )}
          </li>
        ))}
      </ol>
      {editing === newNumber ? (
        <div className="card mt-3 p-4">
          <MeetingEditor
            auth={auth}
            view={view}
            setView={setView}
            number={newNumber}
            date={newDate}
            book={null}
            canDelete={false}
            onClose={() => setEditing(null)}
            isNew
          />
        </div>
      ) : (
        <button type="button" onClick={() => setEditing(newNumber)} className="btn-secondary mt-3">
          Add meeting No. {newNumber}
        </button>
      )}
    </section>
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
  onClose: () => void;
  isNew?: boolean;
}) {
  const [date, setDate] = useState(date0);
  const [book, setBook] = useState<PickedBook | null>(book0);
  const act = useAction(auth, setView);
  return (
    <div className="space-y-4">
      <p className="font-semibold">{isNew ? `New meeting, No. ${number}` : `No. ${number}`}</p>
      <div>
        <label htmlFor={`d${number}`} className="label">Date</label>
        <input id={`d${number}`} type="date" value={date} onChange={(e) => setDate(e.target.value)} className="field sm:max-w-xs" />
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
            act.run(() => saveMeetingAction(auth, { number, date, title: book?.title ?? "", author: book?.author ?? "" }), onClose)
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

function Details({ auth, view, setView }: { auth: Auth; view: OrganizerView; setView: (v: OrganizerView) => void }) {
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
  });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setF((x) => ({ ...x, [k]: k === "weekday" ? Number(e.target.value) : e.target.value }));
  const act = useAction(auth, setView);

  return (
    <section className="mt-10" aria-labelledby="details">
      <div className="flex items-center gap-2">
        <ShelfIcon size={28} />
        <h2 id="details" className="text-2xl">Club page details</h2>
      </div>
      <form
        className="card mt-4 space-y-5 p-5"
        onSubmit={(e) => {
          e.preventDefault();
          const input: DetailsInput = {
            ...f,
            criteria: f.criteria.split("\n"),
            format: f.format.split("\n"),
          };
          act.run(() => saveDetails(auth, input));
        }}
      >
        <div>
          <label htmlFor="n" className="label">Club name</label>
          <input id="n" value={f.name} onChange={set("name")} maxLength={80} className="field" />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="p" className="label">Where you meet</label>
            <input id="p" value={f.place} onChange={set("place")} maxLength={120} className="field" />
          </div>
          <div>
            <label htmlFor="t" className="label">Town</label>
            <input id="t" value={f.town} onChange={set("town")} maxLength={80} className="field" />
          </div>
        </div>
        {kids && (
          <div>
            <label htmlFor="ag" className="label">Kids&rsquo; ages</label>
            <input id="ag" value={f.ages} onChange={set("ages")} maxLength={40} className="field sm:max-w-xs" />
          </div>
        )}
        <div>
          <label htmlFor="ab" className="label">One line about the club</label>
          <input id="ab" value={f.about} onChange={set("about")} maxLength={280} className="field" />
        </div>
        <div className="grid gap-5 sm:grid-cols-3">
          <div>
            <label htmlFor="wd" className="label">Day</label>
            <select id="wd" value={f.weekday} onChange={set("weekday")} className="field">
              {WEEKDAYS.map((w, i) => <option key={w} value={i}>{w}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="tm" className="label">Time</label>
            <input id="tm" type="time" value={f.time} onChange={set("time")} step={900} className="field" />
          </div>
          <div>
            <label htmlFor="fq" className="label">How often</label>
            <select id="fq" value={f.freq} onChange={set("freq")} className="field">
              {FREQUENCIES.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="cr" className="label">How you choose books <span className="font-normal text-muted">(one per line)</span></label>
          <textarea id="cr" value={f.criteria} onChange={set("criteria")} rows={5} className="field" />
        </div>
        <div>
          <label htmlFor="fm" className="label">How a meeting runs <span className="font-normal text-muted">(one step per line)</span></label>
          <textarea id="fm" value={f.format} onChange={set("format")} rows={5} className="field" />
        </div>
        {act.error && <p role="alert" className="font-semibold">{act.error}</p>}
        <div className="flex items-center gap-3">
          <button disabled={act.pending} className="btn-primary">{act.pending ? "Saving…" : "Save changes"}</button>
          {act.saved && !act.pending && <p role="status" className="text-muted">Saved.</p>}
        </div>
      </form>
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
        <h2 id="members" className="text-2xl">Members and invites</h2>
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
                className="flex min-h-12 cursor-pointer items-center gap-2 rounded-md border-[1.5px] border-stream bg-card px-3 has-[:checked]:border-ink has-[:checked]:bg-paper"
              >
                <input
                  type="radio"
                  name="who"
                  checked={view.whoCanInvite === v}
                  onChange={() => act.run(() => setWhoCanInvite(auth, v))}
                  className="size-4 accent-ink"
                />
                <span>{l}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <p className="text-sm text-muted">
          Link shared too widely?{" "}
          <button type="button" onClick={() => act.run(() => resetInviteLink(auth))} className="font-semibold text-ink underline">
            Make a new invite link
          </button>
          . The old one stops working; members stay members.
        </p>
      </div>

      <div className="card mt-4 p-5">
        <h3 className="text-xl">
          {view.members.length} {view.members.length === 1 ? "member" : "members"}
        </h3>
        {view.members.length === 0 ? (
          <p className="mt-2 text-muted">Nobody has joined with an account yet. Send the invite link above.</p>
        ) : (
          <ul className="mt-3 divide-y divide-rule">
            {view.members.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5">
                <span className="min-w-0 flex-1 font-semibold">
                  {m.name}
                  {view.me?.id === m.id ? <span className="font-normal text-muted"> (you)</span> : null}
                </span>
                <span className="text-sm text-muted">{m.role === "organizer" ? "Organizer" : "Member"}</span>
                {m.role === "member" ? (
                  <button type="button" onClick={() => act.run(() => setRole(auth, m.id, "organizer"))} className="text-sm font-semibold underline">
                    Make organizer
                  </button>
                ) : organizers > 1 ? (
                  <button type="button" onClick={() => act.run(() => setRole(auth, m.id, "member"))} className="text-sm font-semibold underline">
                    Make member
                  </button>
                ) : null}
                {(m.role === "member" || organizers > 1) && view.me?.id !== m.id && (
                  <button type="button" onClick={() => act.run(() => removeMemberAction(auth, m.id))} className="text-sm font-semibold underline">
                    Remove
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="card mt-4 p-5">
        <h3 className="text-xl">Proposed books</h3>
        <p className="mt-1 text-sm text-muted">
          {openMeeting
            ? `“Make it the next book” sets the book for No. ${openMeeting.number} on ${formatDate(openMeeting.date)}.`
            : "Every meeting on the list has a book, so “Make it the next book” adds a new meeting."}
        </p>
        <div className="mt-4">
          <ProposalList
            proposals={view.proposals}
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
                  <button type="button" onClick={() => setPicking(null)} className="text-sm font-semibold underline">Cancel</button>
                </span>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={act.pending}
                    onClick={() => (openMeeting ? act.run(() => pickProposal(auth, p.id)) : setPicking(p.id))}
                    className="btn-primary min-h-10 px-3 text-sm"
                  >
                    Make it the next book
                  </button>
                  <button type="button" onClick={() => act.run(() => dismissProposal(auth, p.id))} className="text-sm font-semibold underline">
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
