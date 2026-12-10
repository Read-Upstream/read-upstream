"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { rsvp } from "@/app/meeting-actions";
import type { Answer } from "@/lib/meetings";

const LABEL: Record<Answer, string> = { yes: "I'm coming", maybe: "Maybe", no: "Can't make it" };

/**
 * A club open to every Read Upstream account (OPEN_CLUBS): someone not in it yet answers here.
 * "I'm coming" or "Maybe" joins the club, and the page then shows everything members see.
 */
export function OpenRsvp({ slug, number, clubName, mine }: { slug: string; number: number; clubName: string; mine: Answer | null }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  return (
    <section className="card mt-6 p-5" aria-labelledby="open-rsvp">
      <h2 id="open-rsvp" className="text-subheading">You&rsquo;re invited. Are you coming?</h2>
      <p className="mt-1 text-sm text-fg-muted">
        Everyone on Read Upstream is welcome at {clubName}. Saying yes or maybe adds you to the club, so you get the video link and can add discussion questions.
      </p>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Your answer">
        {(["yes", "maybe", "no"] as Answer[]).map((a) => (
          <button
            key={a}
            type="button"
            disabled={pending}
            aria-pressed={mine === a}
            className="chip"
            onClick={() =>
              start(async () => {
                setError("");
                const r = await rsvp(slug, number, a, 0);
                if (!r.ok) return setError(r.error);
                router.refresh();
              })
            }
          >
            {LABEL[a]}
          </button>
        ))}
      </div>
      {error && <p role="alert" className="mt-2 font-semibold">{error}</p>}
    </section>
  );
}
