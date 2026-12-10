"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createMarathonEvent, saveMarathonEvent, type EventFormState } from "@/app/marathon-actions";
import { MARATHONS } from "@/lib/marathons";
import { DEFAULT_RULES, type EventDetails, type EventPrivate, type Visibility } from "@/lib/marathon-event-types";
import { rememberKey } from "@/lib/organizer-key";

const SLEEPING_DEFAULT =
  "Chaperoned sleepover at the venue. Bring a sleeping bag, pillow and toothbrush. Separate rooms for boys and girls, with adults in each.";
const BRING_DEFAULT = "Your own copy of the book if you have one (we'll have spares), a water bottle, warm clothes for an outdoor break.";

const VISIBILITY: [Visibility, string, string][] = [
  ["listed", "Anyone", "Listed under Coming up on the Read-a-thons page and as a dot on the map. Families can reply."],
  ["private", "Private group", "The map shows a dot in your town marked \u201cPrivate group\u201d, with no name or link. Only people you send the link to can see it."],
  ["hidden", "Only people with the link", "Not listed anywhere on the site."],
];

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
            <fieldset key={i} className="rounded-md border border-line p-3">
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
          <input id="f-group" name="group" className="field" defaultValue={d?.group} placeholder="Maple Grove Youth Group" required />
        </Field>
        <Field id="f-audience" label="Who it's for" hint="Ages help parents decide.">
          <input id="f-audience" name="audience" className="field" defaultValue={d?.audience} placeholder="Young men ages 12 to 17, and their dads" />
        </Field>
        <Field id="f-host" label="Your first name" err={e("host")}>
          <input id="f-host" name="host" className="field" defaultValue={d?.host} autoComplete="given-name" required />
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
        <Field id="f-placeName" label="Place">
          <input id="f-placeName" name="placeName" className="field" defaultValue={d?.placeName} placeholder="The church building, a home, a cabin" />
        </Field>
        <Field id="f-town" label="Town" err={e("town")}>
          <input id="f-town" name="town" className="field" defaultValue={d?.town} placeholder="Provo, Utah" required />
        </Field>
        <Field id="f-address" label="Street address (optional)" hint="Kept private until you set the final date. Then it shows on the invite.">
          <input id="f-address" name="address" className="field" defaultValue={filled?.priv.address} autoComplete="street-address" />
        </Field>
        <fieldset>
          <legend className="label">Who can find it</legend>
          <div className="mt-1 space-y-2">
            {VISIBILITY.map(([v, label, hint]) => (
              <label key={v} className="flex cursor-pointer items-start gap-2">
                <input type="radio" name="visibility" value={v} defaultChecked={(filled?.visibility ?? "listed") === v} className="mt-1 size-4 accent-fg" />
                <span>
                  <span className="font-semibold">{label}</span>
                  <span className="block text-sm text-fg-muted">{hint}</span>
                </span>
              </label>
            ))}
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
            <textarea id="f-sleeping" name="sleeping" rows={3} className="field" defaultValue={d?.sleeping ?? SLEEPING_DEFAULT} />
          </Field>
        )}
        <Field id="f-chaperones" label="Chaperones" hint="One per line, first names and roles. Plan for at least two adults at all times, and one adult off the reading rotation.">
          <textarea id="f-chaperones" name="chaperones" rows={3} className="field" defaultValue={d?.chaperones.join("\n")} placeholder={"Jordan (organizer)\nSarah\nMike (overnight)"} />
        </Field>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="serif text-heading">Food, cost and what to bring</legend>
        <Field id="f-food" label="Food">
          <textarea id="f-food" name="food" rows={2} className="field" defaultValue={d?.food ?? "Meals and a snack table provided. Tell us about allergies when you reply."} />
        </Field>
        <Field id="f-cost" label="Cost">
          <input id="f-cost" name="cost" className="field" defaultValue={d?.cost ?? "Free"} />
        </Field>
        <Field id="f-bring" label="What to bring">
          <textarea id="f-bring" name="bring" rows={2} className="field" defaultValue={d?.bring ?? BRING_DEFAULT} />
        </Field>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="serif text-heading">Rules and forms</legend>
        <Field id="f-rules" label="House rules" hint="Mention any activity that needs a parent's OK, like a cold plunge or a hike.">
          <textarea id="f-rules" name="rules" rows={3} className="field" defaultValue={d?.rules ?? DEFAULT_RULES} />
        </Field>
        <Field id="f-formsUrl" label="Permission or medical form link (optional)" hint="Your organization's own form. Read Upstream never collects medical details." err={e("formsUrl")}>
          <input id="f-formsUrl" name="formsUrl" type="url" className="field" defaultValue={d?.formsUrl} placeholder="https://" />
        </Field>
        <Field id="f-note" label="A note from you (optional)">
          <textarea id="f-note" name="note" rows={3} className="field" defaultValue={d?.note} placeholder="Why we're doing this, and what it'll be like." />
        </Field>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="serif text-heading">Your private organizer link</legend>
        <Field id="f-email" label="Email (optional, private)" hint="So you can find your organizer link again. Never shown on the invite." err={e("email")}>
          <input id="f-email" name="email" type="email" className="field" defaultValue={filled?.priv.email} autoComplete="email" />
        </Field>
      </fieldset>

      {err && !err.field && <p role="alert" className="font-semibold">{err.message}</p>}
      <button className="btn-primary w-full @xl:w-auto" disabled={pending}>
        {pending ? "Saving…" : edit ? "Save changes" : "Make the invite"}
      </button>
    </form>
  );
}
