"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createMarathonEvent, saveMarathonEvent, type EventFormState } from "@/app/marathon-actions";
import { MARATHONS, STEADY_WPM, TYPICAL_HIGH, TYPICAL_LOW, fmtHours, paceVerdict, planFromPreset, schedule } from "@/lib/marathons";
import { MIN_PAGES, OWN_BOOK_ID, bookMarathon } from "@/lib/book-marathon";
import { BookChoice, type Choice } from "./BookChoice";
import { SAMPLE_RULES, type EventDetails, type EventPrivate, type Visibility } from "@/lib/marathon-event-types";
import { rememberKey } from "@/lib/organizer-key";
import { AudiencePicker, OptionCards, OrganizerEmail } from "@/components/FormChoices";
import type { Audience } from "@/lib/types";

// No field starts filled in with made-up answers: an empty field with an "e.g." example (Jordan, 10 Dec).
// Private group is the default: a read-a-thon is usually for one ward, troop or co-op (Jordan, 10 Dec).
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
}: {
  initialBook?: string;
  edit?: { slug: string; orgKey: string; details: EventDetails; priv: EventPrivate; visibility?: Visibility };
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
  const [audience, setAudience] = useState<Audience | null>(d?.audienceKind ?? null);
  const [visibility, setVisibility] = useState<Visibility>(filled?.visibility ?? "private");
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
  const pace = (() => {
    if (!m || !preset || !liveDays.length) return null;
    const r = schedule(m, { ...planFromPreset(preset), days: liveDays, nightAfter: null });
    const reading = r.days.reduce((a, x) => a + x.readingMinutes, 0);
    return { wpm: m.words / reading, hours: m.words / STEADY_WPM / 60 };
  })();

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
        {pace && <PaceNote {...pace} />}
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
        <div id="f-dates">
          <p className="label">Date options</p>
          <p className="mb-2 text-sm text-fg-muted">
            {days.length > 1 ? "Pick the first day of each option; it runs into the next day." : "Families say which dates work, and you pick the winner."}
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
          {e("dates") && <p role="alert" className="mt-1 font-semibold">{e("dates")}</p>}
          <label className="mt-3 flex cursor-pointer items-center gap-2">
            <input type="checkbox" name="monthOnly" value="yes" defaultChecked={d?.monthOnly} className="check" />
            The day isn&rsquo;t settled yet. Show only the month.
          </label>
        </div>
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
        <Field id="f-address" label="Street address (optional)" hint="Kept private until you set the final date. Then it shows on the invite.">
          <input id="f-address" name="address" className="field" defaultValue={filled?.priv.address} autoComplete="street-address" />
        </Field>
        <fieldset>
          <legend className="label">Who can find it</legend>
          <div className="mt-1">
            <OptionCards name="visibility" options={VISIBILITY} value={visibility} onChange={setVisibility} cols={1} />
          </div>
        </fieldset>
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

      <fieldset className="space-y-4">
        <legend className="serif text-heading">Your private organizer link</legend>
        <span id="f-email" />
        <OrganizerEmail what="read-a-thon" defaultValue={filled?.priv.email || undefined} error={e("email")} />
      </fieldset>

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

/**
 * How fast the group must read to finish in these times. Jordan's test (11 Dec): reading 1 Nephi 1–11 as fast as
 * he could took the 50 minutes planned, about 196 words a minute, too fast for his young men to follow.
 */
function PaceNote({ wpm, hours }: { wpm: number; hours: number }) {
  const v = paceVerdict(wpm);
  const n = Math.round(wpm);
  if (v === "fast")
    return (
      <p role="status" className="rounded-md border-l-4 border-accent bg-surface p-3">
        <strong>Too fast to keep up:</strong> these times need about {n} words a minute. A group reading aloud manages {TYPICAL_LOW} to{" "}
        {TYPICAL_HIGH} for hours. At a steady {STEADY_WPM}, the reading alone takes about {fmtHours(hours)} hours, plus breaks. Add time, or
        choose a longer format.
      </p>
    );
  return (
    <p role="status" className="text-sm text-fg-muted">
      About {n} words a minute{v === "slow" ? ": unhurried, with room for longer breaks." : ", a pace a group reading aloud can keep."}
    </p>
  );
}
