"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { startClub, type StartState } from "@/app/club-actions";
import { isKidsClub, suggestName } from "@/lib/clubs";
import { AudiencePicker, OptionCards, OrganizerEmail } from "@/components/FormChoices";
import { rememberKey } from "@/lib/organizer-key";
import { ClubBenefits } from "@/components/ClubBenefits";
import type { Audience } from "@/lib/types";

const KINDS = [
  ["new", "A new club", "We'll help you start one from scratch."],
  ["existing", "A club that already meets", "Keep your name and schedule. Bring your past books and members."],
] as const;
const MEETS = [
  ["in_person", "In person", "At a home, library, church or anywhere you gather."],
  ["online", "Virtual", "By video call: Zoom, Google Meet or any link. Members can be anywhere."],
] as const;

export function StartForm({ initialKind = "new" }: { initialKind?: "new" | "existing" }) {
  // A plain submit handler (not a form action) so a validation error never clears what was typed.
  const [state, setState] = useState<StartState>({ status: "idle", message: "" });
  const [pending, startTransition] = useTransition();
  const [audience, setAudience] = useState<Audience | null>(null);
  const [town, setTown] = useState("");
  const [online, setOnline] = useState(false);
  const [kind, setKind] = useState<"new" | "existing">(initialKind);
  const existing = kind === "existing";
  const router = useRouter();

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    if (online) data.set("tz", Intl.DateTimeFormat().resolvedOptions().timeZone ?? "");
    startTransition(async () => {
      const r = await startClub(state, data);
      setState(r);
      if (r.status === "ok") {
        rememberKey(r.slug, r.key);
        router.push(`/c/${r.slug}/organize?k=${encodeURIComponent(r.key)}&setup=1`);
      }
    });
  }

  const kids = audience ? isKidsClub(audience) : false;
  const err = state.status === "error" ? state : null;

  return (
    <>
    <form onSubmit={submit} className="space-y-8" noValidate>
      <fieldset>
        <legend className="serif text-heading">Is your club new?</legend>
        <div className="mt-3">
          <OptionCards name="kind" options={KINDS} value={kind} onChange={setKind} />
        </div>
      </fieldset>

      {existing && (
        <fieldset className="space-y-4">
          <legend className="serif text-heading">Your club</legend>
          <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
            <div>
              <label htmlFor="name" className="label">Club name</label>
              <input
                id="name"
                name="name"
                placeholder="e.g. Tuesday Night Book Club"
                maxLength={80}
                className="field"
                aria-invalid={err?.field === "name" || undefined}
              />
              {err?.field === "name" && <p role="alert" className="mt-1 font-semibold">{err.message}</p>}
            </div>
            <div>
              <label htmlFor="founded" className="label">Meeting since <span className="font-normal text-fg-muted">(optional)</span></label>
              <input id="founded" name="founded" type="month" max={new Date().toISOString().slice(0, 7)} className="field" />
            </div>
          </div>
        </fieldset>
      )}

      <AudiencePicker value={audience} onChange={setAudience} error={err?.field === "audience" ? err.message : undefined} />

      {kids && (
        <div className="card space-y-4 border-accent p-5">
          <p>
            Kids&rsquo; clubs are always run by a parent. You&rsquo;ll be the organizer: you set the books and dates, and
            you fill in the record with the kids.
          </p>
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              name="parent"
              value="yes"
              onChange={() => err?.field === "parent" && setState({ status: "idle", message: "" })}
              className="check mt-1"
            />
            <span className="font-semibold">I&rsquo;m a parent, and I&rsquo;ll run this club.</span>
          </label>
          {err?.field === "parent" && <p role="alert" className="font-semibold">{err.message}</p>}
          <div>
            <label htmlFor="ages" className="label">Kids&rsquo; ages (optional)</label>
            <input id="ages" name="ages" placeholder="e.g. Ages 8 to 12" maxLength={40} className="field sm:max-w-xs" />
          </div>
        </div>
      )}

      <fieldset className="space-y-4">
        <legend className="serif text-heading">Where?</legend>
        <OptionCards name="meets" options={MEETS} value={online ? "online" : "in_person"} onChange={(v) => setOnline(v === "online")} />
        <div className="grid gap-4 sm:grid-cols-[1fr_10rem]">
          <div>
            <label htmlFor="town" className="label">
              {online ? <>Where most of you live <span className="font-normal text-fg-muted">(optional)</span></> : "City"}
            </label>
            <input
              id="town"
              name="town"
              autoComplete="address-level2"
              maxLength={80}
              value={town}
              onChange={(e) => setTown(e.target.value)}
              className="field"
              aria-invalid={err?.field === "town" || undefined}
            />
            {err?.field === "town" && <p role="alert" className="mt-1 font-semibold">{err.message}</p>}
          </div>
          <div>
            <label htmlFor="zip" className="label">Zip code <span className="font-normal text-fg-muted">(optional)</span></label>
            <input id="zip" name="zip" inputMode="numeric" autoComplete="postal-code" maxLength={5} className="field" />
            {err?.field === "zip" && <p role="alert" className="mt-1 font-semibold">{err.message}</p>}
          </div>
        </div>
        <p className="text-sm text-fg-muted">
          {online
            ? "You'll add your video call link next. Only members will see it."
            : "Your zip code lets us point people near you who sign up toward your club. It is never shown."}
        </p>
      </fieldset>

      <OrganizerEmail what="club" error={err?.field === "email" ? err.message : undefined} />

      <div aria-hidden="true" className="absolute -left-[9999px]">
        <label htmlFor="website">Leave this empty</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      {err && !err.field && <p role="alert" className="font-semibold">{err.message}</p>}

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={pending || state.status === "ok"} className="btn-primary px-8">
          {pending || state.status === "ok" ? (existing ? "Bringing your club…" : "Creating your club…") : existing ? "Bring my club" : "Create my club"}
        </button>
        {!existing && audience && (online || town.trim().length > 1) && (
          <p className="text-fg-muted">
            We&rsquo;ll call it <span className="serif text-subheading text-fg">{suggestName(audience, town, online)}</span>. You can
            rename it next.
          </p>
        )}
      </div>
    </form>
    <ClubBenefits kind={kind} />
    </>
  );
}
