"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { startClub, type StartState } from "@/app/club-actions";
import { isKidsClub, suggestName } from "@/lib/clubs";
import { AudiencePicker, OptionCards } from "@/components/FormChoices";
import { ClubBenefits } from "@/components/ClubBenefits";
import type { Audience } from "@/lib/types";

const KINDS = [
  ["new", "A new club", "We'll help you start one from scratch."],
  ["existing", "A club that already meets", "Keep your name and schedule. Bring your past books and members."],
] as const;
const MEETS = [
  ["in_person", "In person", "At a home, library, church or anywhere you gather."],
  ["virtual", "Virtual", "By video call: Zoom, Google Meet or any link. Members can be anywhere."],
] as const;

/** Who is starting the club: the signed-in account, or null (the form asks for name, email and password). */
export type Starter = { name: string; email: string } | null;

/** Details filled in by the link that opened the form (docs/api.md). */
export type Prefill = { name: string; audience: Audience | null; ages: string; town: string; zip: string; virtual: boolean };

export function StartForm({
  initialKind = "new",
  me,
  fill,
  carry,
  here,
}: {
  initialKind?: "new" | "existing";
  me: Starter;
  fill: Prefill;
  /** Query to take along to the club's setup: its first book, and the way back to an app. */
  carry: string;
  /** This page's own address, to come back to after signing in. */
  here: string;
}) {
  // A plain submit handler (not a form action) so a validation error never clears what was typed.
  const [state, setState] = useState<StartState>({ status: "idle", message: "" });
  const [pending, startTransition] = useTransition();
  const [audience, setAudience] = useState<Audience | null>(fill.audience);
  const [town, setTown] = useState(fill.town);
  const [online, setOnline] = useState(fill.virtual);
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
        router.push(`/c/${r.slug}/organize?setup=1${carry ? `&${carry}` : ""}`);
        router.refresh();
      }
    });
  }

  const kids = audience ? isKidsClub(audience) : false;
  const givenName = fill.name.length < 3 ? "" : fill.name;
  const newName = givenName || (audience ? suggestName(audience, town, online) : "");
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
                defaultValue={fill.name}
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

      {!existing && fill.name && <input type="hidden" name="name" value={fill.name} />}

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
            <input id="ages" name="ages" defaultValue={fill.ages} placeholder="e.g. Ages 8 to 12" maxLength={40} className="field sm:max-w-xs" />
          </div>
        </div>
      )}

      <fieldset className="space-y-4">
        <legend className="serif text-heading">Where?</legend>
        <OptionCards name="meets" options={MEETS} value={online ? "virtual" : "in_person"} onChange={(v) => setOnline(v === "virtual")} />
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
            <input id="zip" name="zip" defaultValue={fill.zip} inputMode="numeric" autoComplete="postal-code" maxLength={5} className="field" />
            {err?.field === "zip" && <p role="alert" className="mt-1 font-semibold">{err.message}</p>}
          </div>
        </div>
        <p className="text-sm text-fg-muted">
          {online
            ? "You'll add your video call link next. Only members will see it."
            : "Your zip code lets us point people near you who sign up toward your club. It is never shown."}
        </p>
      </fieldset>

      <YourAccount me={me} here={here} err={err} />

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
            We&rsquo;ll call it <span className="serif text-subheading text-fg">{newName}</span>. You can
            rename it next.
          </p>
        )}
      </div>
    </form>
    <ClubBenefits kind={kind} />
    </>
  );
}

/**
 * The organizer's account. The club is tied to it, so they get back to their club tools by signing in anywhere, with
 * no private link to keep (Jordan, 12 Dec).
 */
function YourAccount({ me, here, err }: { me: Starter; here: string; err: { field?: string; message: string } | null }) {
  const e = (f: string) => (err?.field === f ? <p role="alert" className="mt-1 font-semibold">{err.message}</p> : null);
  if (me)
    return (
      <fieldset className="space-y-2">
        <legend className="serif text-heading">You&rsquo;ll run it</legend>
        <p>
          The club goes on your account, <span className="font-semibold">{me.email}</span>. Sign in on any phone or computer to
          get back to it. You can add co-organizers later.
        </p>
      </fieldset>
    );
  return (
    <fieldset className="space-y-4">
      <legend className="serif text-heading">Your account</legend>
      <p className="text-fg-muted">
        Your club goes on this account. Sign in on any phone or computer to run it; forgot your password? We&rsquo;ll email you
        a link. Already have an account?{" "}
        <Link href={`/signin?next=${encodeURIComponent(here)}`} className="link">Sign in first</Link>.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="your_name" className="label">Your name</label>
          <input id="your_name" name="your_name" autoComplete="name" maxLength={80} className="field" aria-invalid={err?.field === "your_name" || undefined} />
          <p className="mt-1 text-sm text-fg-muted">Members see this. First name is fine.</p>
          {e("your_name")}
        </div>
        <div>
          <label htmlFor="email" className="label">Your email</label>
          <input id="email" name="email" type="email" autoComplete="email" maxLength={254} className="field" aria-invalid={err?.field === "email" || undefined} />
          <p className="mt-1 text-sm text-fg-muted">
            Never shown on your page, never shared or sold. <Link href="/privacy" className="link">Privacy</Link>
          </p>
          {e("email")}
        </div>
        <div>
          <label htmlFor="password" className="label">Password</label>
          <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} className="field" aria-invalid={err?.field === "password" || undefined} />
          <p className="mt-1 text-sm text-fg-muted">At least 8 characters.</p>
          {e("password")}
        </div>
      </div>
      <label className="flex cursor-pointer items-start gap-3">
        <input type="checkbox" name="adult" value="yes" className="check mt-1" />
        <span>I&rsquo;m 18 or older.</span>
      </label>
      {e("adult")}
    </fieldset>
  );
}
