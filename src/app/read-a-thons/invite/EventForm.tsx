"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createMarathonEvent, saveMarathonEvent, type EventFormState } from "@/app/marathon-actions";
import { MARATHONS } from "@/lib/marathons";
import { SAMPLE_RULES, type EventDetails, type EventPrivate, type Visibility } from "@/lib/marathon-event-types";
import { rememberKey } from "@/lib/organizer-key";
import { AudiencePicker, OptionCards, OrganizerEmail } from "@/components/FormChoices";
import type { Audience } from "@/lib/types";

// No field starts filled in with made-up answers: an empty field with an "e.g." example (Jordan, 10 Dec).
// Private group is the default: a read-a-thon is usually for one ward, troop or co-op (Jordan, 10 Dec).
const VISIBILITY = [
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
  sample,
  onSaved,
}: {
  initialBook?: string;
  edit?: { slug: string; orgKey: string; details: EventDetails; priv: EventPrivate; visibility?: Visibility };
  /** Filled-in example answers for a new invite (the demo phone on /read-a-thons). Not saved anywhere. */
  sample?: { details: EventDetails; priv: EventPrivate; visibility?: Visibility };
  onSaved?: () => void;
}) {
  const filled = edit ?? sample;
  const d = filled?.details;
  const [book, setBook] = useState(d?.marathonId ?? (MARATHONS.some((m) => m.id === initialBook) ? initialBook! : MARATHONS[0].id));
  const m = MARATHONS.find((x) => x.id === book)!;
  const [presetId, setPresetId] = useState(d?.presetId ?? m.presets[0].id);
  const preset = m.presets.find((p) => p.id === presetId) ?? m.presets[0];
  const [overnight, setOvernight] = useState(d ? d.overnight : preset.days.length > 1);
  const [audience, setAudience] = useState<Audience | null>(d?.audienceKind ?? null);
  const [visibility, setVisibility] = useState<Visibility>(filled?.visibility ?? "private");
  const [dates, setDates] = useState<string[]>(d?.dates.length ? [...d.dates, ...Array(Math.max(0, 3 - d.dates.length)).fill("")] : ["", "", ""]);
  const [state, setState] = useState<EventFormState>({ status: "idle", message: "" });
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const err = state.status === "error" ? state : null;
  const e = (f: string) => (err?.field === f ? err.message : undefined);
  const days = d && d.presetId === preset.id && d.marathonId === m.id ? d.days : preset.days;

  function chooseBook(id: string) {
    setBook(id);
    const nm = MARATHONS.find((x) => x.id === id)!;
    setPresetId(nm.presets[0].id);
    setOvernight(nm.presets[0].days.length > 1);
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
        <Field id="f-marathonId" label="Book">
          <select id="f-marathonId" name="marathonId" className="field" value={book} onChange={(x) => chooseBook(x.target.value)}>
            {MARATHONS.map((x) => (
              <option key={x.id} value={x.id}>{x.title}</option>
            ))}
          </select>
        </Field>
        <Field id="f-presetId" label="Format">
          <select id="f-presetId" name="presetId" className="field" value={preset.id} onChange={(x) => setPresetId(x.target.value)}>
            {m.presets.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </Field>
        <div className="grid gap-4 @xl:grid-cols-2" key={`${m.id}-${preset.id}`}>
          {days.map((day, i) => (
            <fieldset key={i} className="inset">
              <legend className="px-1 text-sm font-semibold">{days.length > 1 ? `Day ${i + 1}` : "The day"}</legend>
              <input type="hidden" name={`day${i}label`} defaultValue={day.label} />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="label" htmlFor={`d${i}s`}>Start</label>
                  <input id={`d${i}s`} name={`day${i}start`} type="time" className="field" defaultValue={day.start} />
                </div>
                <div>
                  <label className="label" htmlFor={`d${i}e`}>End</label>
                  <input id={`d${i}e`} name={`day${i}end`} type="time" className="field" defaultValue={day.end === "24:00" ? "00:00" : day.end} />
                </div>
              </div>
            </fieldset>
          ))}
        </div>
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
        <p className="text-sm text-fg-muted">You can fine-tune breaks and print the wall chart from the book&rsquo;s page once you&rsquo;ve set a date.</p>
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
