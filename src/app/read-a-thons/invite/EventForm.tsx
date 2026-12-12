"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createMarathonEvent, saveMarathonEvent, type EventFormState } from "@/app/marathon-actions";
import { MARATHONS, readingPlan } from "@/lib/marathons";
import { PaceWarning } from "@/components/ReadingSchedule";
import { MIN_PAGES, OWN_BOOK_ID, bookMarathon } from "@/lib/book-marathon";
import { BookChoice, type Choice } from "./BookChoice";
import { ASKABLE_HELPS, SAMPLE_RULES, type EventDetails, type EventPrivate, type Visibility } from "@/lib/marathon-event-types";
import { rememberKey } from "@/lib/organizer-key";
import { AudiencePicker, OptionCards, OrganizerEmail } from "@/components/FormChoices";
import type { Audience } from "@/lib/types";

// No field starts filled in with made-up answers: an empty field with an "e.g." example (Jordan, 10 Dec).
// Private group is the default: a read-a-thon is usually for one ward, troop or co-op (Jordan, 10 Dec).
/** Set the date, or let families weigh in on a few (Jordan, 11 Dec). Replaces "Show only the month". */
export const DATE_MODES = [
  ["set", "Set the date and time", "You've decided. The invite shows the exact date, and families just say if they're coming."],
  ["propose", "Propose date options", "Families say which dates work, and you pick the winner. Until then, listings on the site show only the month."],
] as const;
export type DateMode = (typeof DATE_MODES)[number][0];

export const VISIBILITY = [
  ["private", "Private group", "The map shows a dot in your town marked \u201cPrivate group\u201d, with no name or link. Only people you send the link to can see it."],
  ["listed", "Anyone", "Listed under Coming up on the Read-a-thons page and as a dot on the map. Families can reply."],
  ["hidden", "Only people with the link", "Not listed anywhere on the site."],
] as const satisfies readonly (readonly [Visibility, string, string])[];

function Field({ id, label, hint, err, children }: { id: string; label: string; hint?: string; err?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      {children}
      {hint && <p className="mt-1 text-sm text-fg-muted">{hint}</p>}
      {err && <p role="alert" className="mt-1 font-semibold">{err}</p>}
    </div>
  );
}

export function EventForm({
  initialBook,
  edit,
  covers = {},
  onSaved,
  signedIn = false,
}: {
  initialBook?: string;
  /** Signed in (a new invite), or editing one that's on the viewer's account: no email or private link needed. */
  signedIn?: boolean;
  edit?: { slug: string; orgKey: string; details: EventDetails; priv: EventPrivate; visibility?: Visibility; finalDate?: string | null };
  /** Covers of the popular read-a-thon books, by id, for the book chooser. */
  covers?: Record<string, string | null>;
  onSaved?: () => void;
}) {
  const filled = edit;
  const d = filled?.details;
  // No book is chosen for you: search for one, or pick a popular one (Jordan, 11 Dec). "Organize it" on a book brings it along.
  const [choice, setChoice] = useState<Choice | null>(() =>
    d?.book
      ? { kind: "own", title: d.book.title, author: d.book.author, pages: String(d.book.pages), found: "yes" }
      : d && d.marathonId !== OWN_BOOK_ID
        ? { kind: "curated", id: d.marathonId }
        : MARATHONS.some((x) => x.id === initialBook)
          ? { kind: "curated", id: initialBook! }
          : null,
  );
  const ownPages = choice?.kind === "own" ? Number(choice.pages) : 0;
  const ownTitle = choice?.kind === "own" ? choice.title : "";
  const ownAuthor = choice?.kind === "own" ? choice.author : "";
  const curatedId = choice?.kind === "curated" ? choice.id : null;
  const m = useMemo(
    () =>
      curatedId
        ? MARATHONS.find((x) => x.id === curatedId)
        : ownTitle && ownPages >= MIN_PAGES
          ? bookMarathon({ title: ownTitle, author: ownAuthor, pages: Math.round(ownPages) })
          : undefined,
    [curatedId, ownTitle, ownAuthor, ownPages],
  );
  const [presetId, setPresetId] = useState(d?.presetId ?? "");
  const preset = m ? (m.presets.find((p) => p.id === presetId) ?? m.presets[0]) : undefined;
  const [overnight, setOvernight] = useState(d ? d.overnight : false);
  const [secondNightTicked, setSecondNight] = useState(Boolean(d?.secondNight));
  const [audience, setAudience] = useState<Audience | null>(d?.audienceKind ?? null);
  const [visibility, setVisibility] = useState<Visibility>(filled?.visibility ?? "private");
  // An invite with one date that's already set was set outright; anything else is still (or was) a choice of dates.
  const [dateMode, setDateMode] = useState<DateMode | null>(d ? (filled?.finalDate && d.dates.length === 1 ? "set" : "propose") : null);
  const [setDate, setSetDate] = useState(filled?.finalDate ?? "");
  const [dates, setDates] = useState<string[]>(d?.dates.length ? [...d.dates, ...Array(Math.max(0, 3 - d.dates.length)).fill("")] : ["", "", ""]);
  const [state, setState] = useState<EventFormState>({ status: "idle", message: "" });
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const err = state.status === "error" ? state : null;
  const e = (f: string) => (err?.field === f ? err.message : undefined);
  const days = !m || !preset ? [] : d && d.presetId === preset.id && d.marathonId === m.id && d.book?.title === (m.id === OWN_BOOK_ID ? m.title : undefined) ? d.days : preset.days;

  // The times as typed, so the pace below follows them. Keyed by book and format, which reset the fields.
  const gridKey = m && preset ? `${m.id}-${m.words}-${preset.id}` : "";
  const [typed, setTyped] = useState<Record<string, string>>({});
  const setTime = (i: number, k: "start" | "end", v: string) => setTyped((t) => ({ ...t, [`${gridKey}:${i}:${k}`]: v }));
  const liveDays = days.map((day, i) => ({
    ...day,
    start: typed[`${gridKey}:${i}:start`] || day.start,
    end: typed[`${gridKey}:${i}:end`] || day.end,
  }));
  // Only an overnight, two-day format can add a second night.
  const secondNight = overnight && days.length > 1 && secondNightTicked;
  const pace = m && preset && liveDays.length ? readingPlan(m, liveDays).wpm : null;

  function chooseBook(c: Choice | null) {
    // A different book starts on its best-fitting format; editing the page count keeps the chosen one if it still fits.
    if (c?.kind !== choice?.kind || (c?.kind === "curated" && choice?.kind === "curated" && c.id !== choice.id) || (c?.kind === "own" && choice?.kind === "own" && c.title !== choice.title)) setPresetId("");
    setChoice(c);
  }
  function choosePreset(id: string) {
    setPresetId(id);
    const p = m?.presets.find((x) => x.id === id);
    if (p) setOvernight(p.days.length > 1);
  }

  function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const data = new FormData(ev.currentTarget);
    startTransition(async () => {
      const r = edit ? await saveMarathonEvent(edit.slug, edit.orgKey, data) : await createMarathonEvent(state, data);
      setState(r);
      if (r.status === "ok") {
        if (edit) return onSaved?.();
        // Signed in, it's on the account: open the organizer tools without a private key (Jordan, 12 Dec).
        if (signedIn) return router.push(`/read-a-thons/e/${r.slug}/organize?new=1`);
        rememberKey(`marathon:${r.slug}`, r.key);
        router.push(`/read-a-thons/e/${r.slug}/organize?k=${encodeURIComponent(r.key)}&new=1`);
      } else {
        document.getElementById(`f-${r.field ?? "top"}`)?.scrollIntoView({ block: "center" });
      }
    });
  }

  return (
    <form onSubmit={submit} className="@container space-y-10" noValidate>
      <span id="f-top" />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

      <fieldset className="space-y-4">
        <legend className="serif text-heading">The reading</legend>
        <div id="f-marathonId">
          <BookChoice value={choice} onChange={chooseBook} covers={covers} err={err?.field ? { field: err.field, message: err.message } : undefined} />
        </div>
        {m && preset && (
        <>
        <Field id="f-presetId" label="Format" hint={m.id === OWN_BOOK_ID ? "Worked out from the page count: the formats a group could read it in, best fit first." : undefined}>
          <select id="f-presetId" name="presetId" className="field" value={preset.id} onChange={(x) => choosePreset(x.target.value)}>
            {m.presets.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </Field>
        <div className="grid gap-4 @xl:grid-cols-2" key={`${m.id}-${m.words}-${preset.id}`}>
          {liveDays.map((day, i) => (
            <fieldset key={i} className="inset">
              <legend className="px-1 text-sm font-semibold">{days.length > 1 ? `Day ${i + 1}` : "The day"}</legend>
              <input type="hidden" name={`day${i}label`} defaultValue={day.label} />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="label" htmlFor={`d${i}s`}>Start</label>
                  <input id={`d${i}s`} name={`day${i}start`} type="time" className="field" defaultValue={day.start} onChange={(x) => setTime(i, "start", x.target.value)} />
                </div>
                <div>
                  <label className="label" htmlFor={`d${i}e`}>End</label>
                  <input id={`d${i}e`} name={`day${i}end`} type="time" className="field" defaultValue={day.end === "24:00" ? "00:00" : day.end} onChange={(x) => setTime(i, "end", x.target.value)} />
                </div>
              </div>
            </fieldset>
          ))}
        </div>
        {pace !== null && (
          <>
            <p className="text-sm text-fg-muted">
              Every chunk is read at about {Math.round(pace)} words a minute, with lunch, dinner and short breaks at their usual times.
            </p>
            <PaceWarning wpm={pace} />
          </>
        )}
        <fieldset>
          <legend className="label">Show times as</legend>
          <div className="mt-1 flex flex-wrap gap-x-6 gap-y-2">
            <label className="flex cursor-pointer items-center gap-2">
              <input type="radio" name="timeFormat" value="12h" defaultChecked={d?.timeFormat !== "24h"} className="size-4 accent-fg" />
              12-hour (5:00 PM)
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input type="radio" name="timeFormat" value="24h" defaultChecked={d?.timeFormat === "24h"} className="size-4 accent-fg" />
              24-hour (17:00)
            </label>
          </div>
        </fieldset>
        <p className="text-sm text-fg-muted">
          {m.id === OWN_BOOK_ID
            ? "The invite shows the full reading schedule, with a done-by time for each part of the book."
            : "You can fine-tune breaks and print the wall chart from the book\u2019s page once you\u2019ve set a date."}
        </p>
        </>
        )}
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="serif text-heading">Who and when</legend>
        <Field id="f-group" label="Your group" hint="A ward, parish, youth group, troop, homeschool co-op or family." err={e("group")}>
          <input id="f-group" name="group" className="field" defaultValue={d?.group} placeholder="e.g. Maple Grove Youth Group" required />
        </Field>
        <AudiencePicker
          legend="Who it's for"
          legendClassName="label"
          value={audience}
          onChange={setAudience}
          error={e("audience")}
        />
        <Field id="f-audienceNote" label="Ages or more detail (optional)" hint="Ages help parents decide.">
          {/* Invites from before the audience cards kept who it's for as one line: it carries over here. */}
          <input id="f-audienceNote" name="audienceNote" className="field" maxLength={120} defaultValue={d ? (d.audienceKind ? d.audienceNote : d.audience) : undefined} placeholder="e.g. Ages 12 to 17, with their dads" />
        </Field>
        <Field id="f-host" label="Organizer's first name" hint={"A person, not the group: the invite says \u201cOrganized by\u201d this name, and families reply to them."} err={e("host")}>
          <input id="f-host" name="host" className="field" defaultValue={d?.host} autoComplete="given-name" maxLength={40} placeholder="e.g. Sarah" required />
        </Field>
        <fieldset id="f-dates">
          <legend className="label">The date</legend>
          <div className="mt-1">
            <OptionCards name="dateMode" options={DATE_MODES} value={dateMode} onChange={setDateMode} cols={2} />
          </div>
          {dateMode === "set" && (
            <Field id="f-date" label={days.length > 1 ? "First day" : "Date"} hint={days.length > 1 || secondNight ? `It runs ${days.length + (secondNight ? 1 : 0)} days from here${secondNight ? ", counting the morning after the second night" : ", at the times above"}.` : "At the times above."}>
              <input id="f-date" type="date" name="date" className="field mt-1 @xl:w-60" value={setDate} onChange={(ev) => setSetDate(ev.target.value)} />
            </Field>
          )}
          {dateMode === "propose" && (
            <div className="mt-4">
              <p className="label">Date options</p>
              <p className="mb-2 text-sm text-fg-muted">
                {days.length > 1 || secondNight ? "Two or three options. Pick the first day of each; it runs on from there." : "Two or three options."}
              </p>
              <div className="grid gap-2 @xl:grid-cols-3">
                {dates.map((x, i) => (
                  <input
                    key={i}
                    aria-label={`Date option ${i + 1}`}
                    type="date"
                    name="date"
                    className="field"
                    value={x}
                    onChange={(ev) => setDates((ds) => ds.map((y, j) => (j === i ? ev.target.value : y)))}
                  />
                ))}
              </div>
            </div>
          )}
          {e("dates") && <p role="alert" className="mt-1 font-semibold">{e("dates")}</p>}
        </fieldset>
        <Field id="f-replyBy" label="Reply by (optional)">
          <input id="f-replyBy" name="replyBy" type="date" className="field @xl:w-60" defaultValue={d?.replyBy} />
        </Field>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="serif text-heading">Where</legend>
        <Field id="f-placeName" label="Place (optional)">
          <input id="f-placeName" name="placeName" className="field" defaultValue={d?.placeName} placeholder="e.g. The church building, a home or a cabin" />
        </Field>
        <Field id="f-town" label="City" hint="City and state. Puts your dot on the map in the right town." err={e("town")}>
          <input id="f-town" name="town" className="field" defaultValue={d?.town} autoComplete="address-level2" maxLength={80} required />
        </Field>
        <Field id="f-address" label="Street address (optional)" hint={
            dateMode === "propose"
              ? "Shows on the invite once you pick the date. Until then the invite says only the city, so a home address isn't passed around for a day that may not happen."
              : "Shows on the invite."
          }>
          <input id="f-address" name="address" className="field" defaultValue={filled?.priv.address} autoComplete="street-address" />
        </Field>
        <fieldset>
          <legend className="label">Who can find it</legend>
          <div className="mt-1">
            <OptionCards name="visibility" options={VISIBILITY} value={visibility} onChange={setVisibility} cols={1} />
          </div>
        </fieldset>
        {/* On by default (Jordan, 12 Dec): families can pass the invite on to others. */}
        <label className="flex min-h-11 items-start gap-2">
          <input type="checkbox" name="guestSharing" value="yes" className="mt-1" defaultChecked={!d?.sharingOff} />
          <span>
            <span className="font-semibold">Let families share the invite</span>
            <span className="block text-sm text-fg-muted">Shows a Share invite button on the invite, so they can invite friends.</span>
          </span>
        </label>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="serif text-heading">Overnight</legend>
        <label className="flex min-h-11 items-center gap-2 font-semibold">
          <input type="checkbox" name="overnight" value="yes" checked={overnight} onChange={(x) => setOvernight(x.target.checked)} />
          Kids sleep over at the venue
        </label>
        {overnight && (
          <Field id="f-sleeping" label="Sleeping arrangements" hint="What's provided, what to bring, how rooms are split.">
            <textarea
              id="f-sleeping"
              name="sleeping"
              rows={3}
              className="field"
              defaultValue={d?.sleeping}
              placeholder="e.g. Sleeping bag, pillow and toothbrush. Separate rooms for boys and girls, with adults in each."
            />
          </Field>
        )}
        {overnight && days.length > 1 && (
          <div className="inset space-y-3">
            {/* Two-night read-a-thons (Jordan, 12 Dec): the reading days stay the same; a second night after the last one is optional. */}
            <label className="flex min-h-11 items-start gap-2 font-semibold">
              <input type="checkbox" name="secondNight" value="yes" className="mt-1" checked={secondNightTicked} onChange={(x) => setSecondNight(x.target.checked)} />
              <span>
                Offer an optional second night
                <span className="block text-sm font-normal text-fg-muted">
                  Kids can stay over after the last reading day too, then go home the next morning. Families and chaperones each say whether they&rsquo;re staying.
                </span>
              </span>
            </label>
            {secondNight && (
              <Field id="f-morningAfter" label="The morning after (optional)" hint="What happens before everyone heads home.">
                <input id="f-morningAfter" name="morningAfter" className="field" maxLength={160} defaultValue={d?.morningAfter} placeholder="e.g. Church together at 9:00 AM, then parents pick up." />
              </Field>
            )}
          </div>
        )}
        {/* Chaperones are required once kids sleep over (Jordan, 10 Dec); for a day event they're optional. */}
        <Field
          id="f-chaperones"
          label={overnight ? "Chaperones" : "Chaperones (optional)"}
          hint="One per line, first names and roles. Plan for at least two adults at all times, and one adult off the reading rotation."
          err={e("chaperones")}
        >
          <textarea
            id="f-chaperones"
            name="chaperones"
            rows={3}
            className="field"
            required={overnight}
            aria-invalid={e("chaperones") ? true : undefined}
            defaultValue={d?.chaperones.join("\n")}
            placeholder={"e.g. Sarah (organizer)\nMike (overnight)"}
          />
        </Field>
        <Field
          id="f-chaperonesNeeded"
          label="Chaperones needed in all (optional)"
          hint="Counting the ones above. The invite then says how many more you need, with a button to sign up as one."
        >
          <input
            id="f-chaperonesNeeded"
            name="chaperonesNeeded"
            type="number"
            inputMode="numeric"
            min={1}
            max={30}
            className="field max-w-32"
            defaultValue={d?.chaperonesNeeded}
          />
        </Field>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="serif text-heading">Food, cost and what to bring</legend>
        <Field id="f-food" label="Food (optional)">
          <textarea id="f-food" name="food" rows={2} className="field" defaultValue={d?.food} placeholder="e.g. Meals and a snack table provided. Tell us about allergies when you reply." />
        </Field>
        <Field id="f-cost" label="Cost (optional)">
          <input id="f-cost" name="cost" className="field" defaultValue={d?.cost} placeholder="e.g. Free" />
        </Field>
        <Field id="f-bring" label="What to bring (optional)">
          <textarea id="f-bring" name="bring" rows={2} className="field" defaultValue={d?.bring} placeholder="e.g. Your own copy of the book if you have one, a water bottle, warm clothes for an outdoor break." />
        </Field>
        <fieldset>
          <legend className="label">Ask families to help (optional)</legend>
          <p className="mb-1 text-sm text-fg-muted">Ticked ones show on the reply form as &ldquo;Can you help?&rdquo;. Chaperones have their own sign-up.</p>
          <div className="grid gap-1 @xl:grid-cols-3">
            {ASKABLE_HELPS.map(([id, label]) => (
              <label key={id} className="flex min-h-11 items-center gap-2">
                <input type="checkbox" name="askHelp" value={id} defaultChecked={d?.askHelp?.includes(id)} />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="serif text-heading">Rules and forms</legend>
        <Field id="f-rules" label="House rules (optional)" hint="Mention any activity that needs a parent's OK, like a cold plunge or a hike.">
          <textarea id="f-rules" name="rules" rows={3} className="field" defaultValue={d?.rules} placeholder={`e.g. ${SAMPLE_RULES}`} />
        </Field>
        <Field id="f-formsUrl" label="Permission or medical form link (optional)" hint="Your organization's own form. Read Upstream never collects medical details." err={e("formsUrl")}>
          <input id="f-formsUrl" name="formsUrl" type="url" className="field" defaultValue={d?.formsUrl} placeholder="e.g. https://forms.google.com/…" />
        </Field>
        <Field id="f-note" label="A note from you (optional)">
          <textarea id="f-note" name="note" rows={3} className="field" defaultValue={d?.note} placeholder="e.g. Why we're doing this, and what it'll be like." />
        </Field>
      </fieldset>

      {/* Signed in, the read-a-thon goes on the account, and the account's email is how we reach you (Jordan, 12 Dec:
          "Is this private organizer link necessary? I'm already signed into my account"). */}
      {!signedIn && (
        <fieldset className="space-y-4">
          <legend className="serif text-heading">Your private organizer link</legend>
          <span id="f-email" />
          <OrganizerEmail what="read-a-thon" defaultValue={filled?.priv.email || undefined} error={e("email")} />
        </fieldset>
      )}

      {/* Next to the button too, so a Save that didn't go through never looks like one that did. */}
      {err && (
        <p role="alert" className="font-semibold">
          {err.field ? (
            <>
              Not saved yet. {err.message}{" "}
              <a href={`#f-${err.field}`} className="link font-normal">Go to it</a>
            </>
          ) : (
            err.message
          )}
        </p>
      )}
      <button className="btn-primary w-full @xl:w-auto" disabled={pending}>
        {pending ? "Saving…" : edit ? "Save changes" : "Make the invite"}
      </button>
    </form>
  );
}
