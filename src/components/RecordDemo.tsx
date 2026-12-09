"use client";
import { useState, type ReactNode } from "react";
import { Stars } from "@/components/Stars";
import { RECORD_FIELDS } from "@/lib/content";

/**
 * A tap-through copy of the real meeting record (src/app/c/[slug]/m/[number]/record),
 * for the homepage. Same layout and controls, sample data, nothing is saved.
 */
const OTHERS = [5, 4, 4, 3]; // the other phones in the room, all finished
const OTHERS_ROOM = 5; // people who have rated so far, not counting you

function Star({ on }: { on: boolean }) {
  return (
    <svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z"
        fill={on ? "var(--accent)" : "none"}
        stroke={on ? "var(--accent-deep)" : "var(--line-strong)"}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function RecordDemo({ aside }: { aside?: ReactNode } = {}) {
  const [finished, setFinished] = useState<boolean | null>(null);
  const [stars, setStars] = useState<number | null>(null);
  const [questions, setQuestions] = useState([
    "Can you choose your attitude when you can't choose anything else?",
    "Where do we look for meaning now that we used to look elsewhere?",
  ]);
  const [who, setWho] = useState("Anyone who feels stuck");

  const mine = finished && stars ? [stars] : [];
  const rated = OTHERS_ROOM + (finished === null ? 0 : 1);
  const done = OTHERS.length + (finished ? 1 : 0);
  const all = [...OTHERS, ...mine];
  const avg = all.reduce((a, b) => a + b, 0) / all.length;

  return (
    <div className="flex flex-col items-start gap-8 lg:flex-row">
      <div className="w-full max-w-[22rem] shrink-0 overflow-hidden rounded-device border-[10px] border-fg bg-band shadow-lg">
        <div className="relative h-[37rem] overflow-y-auto rounded-screen bg-page [scrollbar-width:none]">
          <div className="sticky top-0 z-10 flex justify-center bg-page pt-2 pb-1" aria-hidden="true">
            <span className="h-5 w-24 rounded-full bg-band" />
          </div>
          <div className="px-4 pb-8 pt-2 text-[0.95rem]">
            <p className="eyebrow text-[0.7rem]">Provo Book Club · Meeting record</p>
            <p className="serif mt-2 text-heading leading-tight">Man&rsquo;s Search for Meaning</p>
            <p className="text-sm text-fg-muted">Viktor Frankl · Meeting 4</p>

            <section className="card mt-4 p-4" aria-label="Your rating (demo)">
              <p className="serif text-subheading">Your rating</p>
              <p className="mt-0.5 text-xs text-fg-muted">Just you, on this phone. Never tied to your name.</p>
              <p className="label mt-3">Did you finish it?</p>
              <div className="grid grid-cols-2 gap-2">
                {([
                  [true, "Yes"],
                  [false, "Not yet"],
                ] as const).map(([v, l]) => (
                  <button
                    key={l}
                    type="button"
                    aria-pressed={finished === v}
                    onClick={() => {
                      setFinished(v);
                      if (!v) setStars(null);
                    }}
                    className="chip px-2"
                  >
                    {l}
                  </button>
                ))}
              </div>
              {finished && (
                <>
                  <p className="label mt-3">Your stars</p>
                  <div className="flex justify-between" role="radiogroup" aria-label="Stars, 1 to 5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        role="radio"
                        aria-checked={stars === n}
                        aria-label={`${n} star${n > 1 ? "s" : ""}`}
                        onClick={() => setStars(n)}
                        className="flex size-11 items-center justify-center rounded-md hover:bg-page"
                      >
                        <Star on={!!stars && n <= stars} />
                      </button>
                    ))}
                  </div>
                </>
              )}
              <div className="mt-3 rounded-md bg-page p-3" aria-live="polite">
                <p className="text-sm font-semibold">
                  So far: {done} of {rated} finished
                </p>
                <p className="mt-1 flex items-center gap-2">
                  <Stars value={Math.round(avg * 10) / 10} /> <span className="text-xs text-fg-muted">{avg.toFixed(1)} average among those who finished</span>
                </p>
              </div>
            </section>

            <section className="card mt-4 space-y-4 p-4" aria-label="Together (demo)">
              <div>
                <p className="serif text-subheading">Together</p>
                <p className="mt-0.5 text-xs text-fg-muted">Anyone can fill these in. Changes show on everyone&rsquo;s phone.</p>
              </div>
              <div>
                <p className="label">Questions the book raised (2 to 5)</p>
                <div className="space-y-2">
                  {questions.map((q, i) => (
                    <textarea
                      key={i}
                      rows={2}
                      value={q}
                      aria-label={`Question ${i + 1}`}
                      placeholder={`Question ${i + 1}`}
                      onChange={(e) => setQuestions(questions.map((x, j) => (j === i ? e.target.value : x)))}
                      className="field resize-none text-sm"
                    />
                  ))}
                </div>
                {questions.length < 5 && (
                  <button type="button" onClick={() => setQuestions([...questions, ""])} className="mt-1 min-h-10 text-sm font-semibold underline">
                    + Add a question
                  </button>
                )}
              </div>
              <div>
                <label htmlFor="demo-who" className="label">Who should read it? (one line)</label>
                <input id="demo-who" value={who} onChange={(e) => setWho(e.target.value)} className="field text-sm" />
              </div>
              <div>
                <p className="label">Books mentioned</p>
                <p className="text-sm">The Gulag Archipelago · Meditations</p>
              </div>
              <div className="border-t border-line pt-3">
                <p className="label">Next book and date</p>
                <p className="serif text-lg leading-tight">The Old Man and the Sea</p>
                <p className="text-sm text-fg-muted">Ernest Hemingway · Thursday, 14 January</p>
              </div>
            </section>
          </div>
        </div>
      </div>

      {aside ?? (
      <div className="max-w-md">
        <p className="serif text-heading leading-tight">Try it. Tap a rating, edit a question.</p>
        <p className="mt-2 text-fg-muted">
          This is the real record form with sample answers. Nothing here is saved. In your club, everyone opens the same link on
          their own phone and it all lands in one place.
        </p>
        <p className="label mt-6">What the record keeps</p>
        <ul className="mt-2 space-y-2">
          {RECORD_FIELDS.map((f) => (
            <li key={f} className="flex gap-2">
              <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
              <span>{f}</span>
            </li>
          ))}
        </ul>
      </div>
      )}
    </div>
  );
}
