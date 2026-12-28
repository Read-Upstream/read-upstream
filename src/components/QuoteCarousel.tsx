"use client";
import { useEffect, useState, type ReactNode } from "react";

export type QuoteSlide = { quote: ReactNode; caption: ReactNode };

/** One quote at a time beside a book cover, with dots and arrows. Advances on its own until someone touches it. */
export function QuoteCarousel({ cover, slides, label }: { cover: ReactNode; slides: QuoteSlide[]; label: string }) {
  const [i, setI] = useState(0);
  const [auto, setAuto] = useState(true);
  useEffect(() => {
    if (!auto || slides.length < 2) return;
    const t = setInterval(() => setI((n) => (n + 1) % slides.length), 9000);
    return () => clearInterval(t);
  }, [auto, slides.length]);
  const go = (n: number) => {
    setAuto(false);
    setI((n + slides.length) % slides.length);
  };

  return (
    <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-10" role="region" aria-roledescription="carousel" aria-label={label}>
      <div className="shrink-0 self-start sm:self-center">{cover}</div>
      <div className="min-w-0 flex-1">
        <div className="grid border-l-4 border-accent pl-5">
          {slides.map((s, n) => (
            <figure
              key={n}
              aria-hidden={n !== i}
              inert={n !== i}
              className={`col-start-1 row-start-1 transition-opacity duration-500 ${n === i ? "opacity-100" : "pointer-events-none opacity-0"}`}
            >
              <blockquote className="serif text-subheading leading-snug sm:text-heading">{s.quote}</blockquote>
              <figcaption className="mt-3 text-sm text-fg-muted">{s.caption}</figcaption>
            </figure>
          ))}
        </div>
        <div className="mt-5 flex items-center gap-3 pl-5">
          <button type="button" onClick={() => go(i - 1)} aria-label="Previous quote" className="flex size-11 items-center justify-center rounded-full border border-line bg-surface hover:bg-page">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
          </button>
          <div className="flex gap-2">
            {slides.map((_, n) => (
              <button
                key={n}
                type="button"
                onClick={() => go(n)}
                aria-label={`Quote ${n + 1} of ${slides.length}`}
                aria-current={n === i}
                className="flex size-6 items-center justify-center"
              >
                <span className={`block size-2.5 rounded-full ${n === i ? "bg-accent-hover" : "bg-line"}`} />
              </button>
            ))}
          </div>
          <button type="button" onClick={() => go(i + 1)} aria-label="Next quote" className="flex size-11 items-center justify-center rounded-full border border-line bg-surface hover:bg-page">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
          </button>
        </div>
      </div>
    </div>
  );
}
