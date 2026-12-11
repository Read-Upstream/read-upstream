"use client";

import Link from "next/link";
import { AUDIENCES } from "@/lib/clubs";
import { AudienceIcon } from "@/components/ClubIcons";
import type { Audience } from "@/lib/types";

/**
 * Form pieces that starting a book club and inviting people to a read-a-thon share, so the two flows ask
 * the same question the same way (Jordan, 10 Dec: "reuse the patterns in each that are relevant").
 */

/** A row of option cards: one choice, each with a short line under it. */
export function OptionCards<T extends string>({
  name,
  options,
  value,
  onChange,
  cols = 2,
}: {
  name: string;
  options: readonly (readonly [T, string, string])[];
  /** null: nothing chosen yet. */
  value: T | null;
  onChange: (v: T) => void;
  cols?: 1 | 2 | 3;
}) {
  return (
    // Container queries, not sm:, so the cards lay out by the form's width (it also runs in the demo phone).
    <div className="@container">
    <div className={`grid gap-3 ${cols === 3 ? "@xl:grid-cols-3" : cols === 2 ? "@md:grid-cols-2" : ""}`}>
      {options.map(([id, label, blurb]) => (
        <label key={id} className="option-card flex flex-col gap-1 px-4 py-4">
          <input type="radio" name={name} value={id} className="sr-only" checked={value === id} onChange={() => onChange(id)} />
          <span className="font-semibold">{label}</span>
          <span className="text-sm leading-snug text-fg-muted">{blurb}</span>
        </label>
      ))}
    </div>
    </div>
  );
}

/** "Who is it for?": the same six audiences, with their icons, for clubs and read-a-thons. */
export function AudiencePicker({
  value,
  onChange,
  error,
  legend = "Who is it for?",
  legendClassName = "serif text-heading",
}: {
  value: Audience | null;
  onChange: (a: Audience) => void;
  error?: string;
  legend?: string;
  legendClassName?: string;
}) {
  return (
    <fieldset id="f-audience">
      <legend className={legendClassName}>{legend}</legend>
      <div className="@container mt-3">
      <div className="grid grid-cols-2 gap-3 @md:grid-cols-3">
        {AUDIENCES.map((a) => (
          <label key={a.id} className="option-card flex flex-col items-center gap-1 px-2 py-4 text-center has-[:checked]:bg-page">
            <input
              type="radio"
              name="audience"
              value={a.id}
              className="sr-only"
              checked={value === a.id}
              onChange={() => onChange(a.id)}
              required
            />
            <AudienceIcon audience={a.id} size={52} />
            <span className="font-semibold">{a.label}</span>
            <span className="text-xs leading-snug text-fg-muted">{a.blurb}</span>
          </label>
        ))}
      </div>
      </div>
      {error && <p role="alert" className="mt-2 font-semibold">{error}</p>}
    </fieldset>
  );
}

/** The organizer's email: required, private, and how they get their organizer link back. */
export function OrganizerEmail({ what, defaultValue, error }: { what: "club" | "read-a-thon"; defaultValue?: string; error?: string }) {
  return (
    <div>
      <label htmlFor="email" className="label">Your email</label>
      <input
        id="email"
        name="email"
        type="email"
        autoComplete="email"
        maxLength={254}
        required
        defaultValue={defaultValue}
        aria-describedby="email-help"
        aria-invalid={error ? true : undefined}
        className="field sm:max-w-md"
      />
      {error && <p role="alert" className="mt-1 font-semibold">{error}</p>}
      <p id="email-help" className="help">
        Your {what} lives on a private organizer link. Your email is how you get it back if you lose it, and how we reach you
        about your {what}. Never shown on your page, never shared or sold.{" "}
        <Link href="/privacy" className="link">Privacy</Link>
      </p>
    </div>
  );
}
