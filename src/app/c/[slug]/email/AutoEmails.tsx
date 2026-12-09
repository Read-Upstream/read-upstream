"use client";

import { useState, useTransition } from "react";
import { saveAutoEmails } from "@/app/club-email-actions";
import type { Template } from "@/lib/email-templates";

type Auto = { announce: boolean; recap: boolean; welcome: boolean };
type Props = {
  slug: string;
  initial: Auto;
  /** The organizer automatic emails come from now, if any are on. */
  from: string | null;
  me: string;
  voting: boolean;
  previews: Record<keyof Auto, Template>;
  on: boolean;
};

export function AutoEmails({ slug, initial, from, me, voting, previews, on }: Props) {
  const [auto, setAuto] = useState(initial);
  const [sender, setSender] = useState(from);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<keyof Auto | null>(null);
  const [pending, start] = useTransition();
  const anyOn = auto.announce || auto.recap || auto.welcome;

  const rows: { key: keyof Auto; title: string; when: string }[] = [
    { key: "announce", title: voting ? "We picked" : "Next book", when: "When you set the next book. Starts with the next book you set from now on." },
    { key: "recap", title: "Recap", when: "The day after each meeting, with a link to add stars and a short review." },
    { key: "welcome", title: "Welcome", when: "To each new member when they join. Only they get it." },
  ];

  function toggle(key: keyof Auto, value: boolean) {
    const next = { ...auto, [key]: value };
    const before = auto;
    setAuto(next);
    setError(null);
    start(async () => {
      const r = await saveAutoEmails(slug, next);
      if (r.ok) setSender(me);
      else {
        setAuto(before);
        setError(r.error);
      }
    });
  }

  return (
    <section className="mt-10" aria-labelledby="auto">
      <h2 id="auto" className="text-subheading">Automatic emails</h2>
      <p className="mt-1 text-sm text-fg-muted">
        Turn on the ones you want, and they send themselves at the right moment. They count toward the 2 a day, and they skip anyone who turned club emails off.
        {!on && " They'll start once club emails are switched on for Read Upstream."}
      </p>
      <div className="card mt-3 divide-y divide-line">
        {rows.map((r) => (
          <div key={r.key} className="p-4">
            <label className="flex cursor-pointer items-start gap-3">
              <input type="checkbox" className="check mt-0.5" checked={auto[r.key]} disabled={pending} onChange={(e) => toggle(r.key, e.target.checked)} />
              <span>
                <span className="font-semibold">{r.title}</span>
                <span className="block text-sm text-fg-muted">{r.when}</span>
              </span>
            </label>
            <button type="button" className="link ml-8 mt-1 text-sm" aria-expanded={open === r.key} onClick={() => setOpen(open === r.key ? null : r.key)}>
              {open === r.key ? "Hide the email" : "See the email"}
            </button>
            {open === r.key && (
              <div className="ml-8 mt-2 rounded-lg border border-line bg-page p-3 text-sm">
                <p className="font-semibold">{previews[r.key].subject}</p>
                <p className="mt-2 whitespace-pre-line">{previews[r.key].body}</p>
              </div>
            )}
          </div>
        ))}
      </div>
      {anyOn && sender && (
        <p className="mt-2 text-sm">
          They come from <span className="font-semibold">{sender}</span>, and replies go to {sender === me ? "you" : sender}.
          {sender !== me && " Change any setting to send them from you instead."}
        </p>
      )}
      {error && <p className="mt-2 text-sm font-semibold" role="alert">{error}</p>}
    </section>
  );
}
