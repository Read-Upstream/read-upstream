"use client";
import { Children, isValidElement, useCallback, useEffect, useRef, useState, type ReactNode } from "react";

/**
 * A heading with a horizontal row of cards under it. Three cards fit across on a wide screen, two on a tablet,
 * one and a bit on a phone. Once there are more than fit, left and right arrows appear beside the heading and
 * page through the row; it also scrolls by swipe or trackpad. Each child is one card; this wraps it in its <li>.
 * `action`, such as a button, sits at the right end of the heading row, before the arrows.
 */
export function CardRow({ heading, label, action, children }: { heading: ReactNode; label: string; action?: ReactNode; children: ReactNode }) {
  const cards = Children.toArray(children);
  const row = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });
  const measure = useCallback(() => {
    const el = row.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
  }, []);
  useEffect(() => {
    measure();
    const el = row.current;
    if (!el) return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measure, cards.length]);
  const page = (dir: 1 | -1) => {
    const el = row.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * el.clientWidth, behavior: reduce ? "auto" : "smooth" });
  };
  const overflows = !(edges.start && edges.end);
  const arrow = "flex size-11 items-center justify-center rounded-full border border-line bg-surface hover:bg-page disabled:opacity-40 disabled:hover:bg-surface";

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        {heading}
        <div className="flex shrink-0 items-center gap-2">
          {action}
          {overflows && (
            <>
              <button type="button" onClick={() => page(-1)} disabled={edges.start} aria-label="Previous clubs" className={arrow}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
              </button>
              <button type="button" onClick={() => page(1)} disabled={edges.end} aria-label="Next clubs" className={arrow}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
              </button>
            </>
          )}
        </div>
      </div>
      <ul
        ref={row}
        aria-label={label}
        onScroll={measure}
        className="mt-4 flex snap-x snap-mandatory gap-4 relative overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {cards.map((card, i) => (
          <li key={isValidElement(card) && card.key != null ? card.key : i} className="w-[85%] shrink-0 snap-start sm:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-2rem)/3)]">
            {card}
          </li>
        ))}
      </ul>
    </div>
  );
}
