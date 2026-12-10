"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Cover } from "@/components/Cover";
import { Stars } from "@/components/Stars";

/**
 * One book in the row. note: a short line under the title (a club, a list, "3 clubs").
 * noteTitle: the full detail behind the note, shown on hover (e.g. every club's name). href: where the book links.
 * rating: stars, 1 to 5 in half steps.
 */
export type CarouselBook = { t: string; a: string; src: string | null; note: string; noteTitle?: string; href?: string; rating?: number | null };

/**
 * The design system's book row: use it for every horizontal list of book covers.
 * A full-width row of books that opens centred on `center` (the best book; x.5 centres between two) and loops:
 * scroll far enough either way and you come back round to where you started.
 * The list is drawn three times; when you settle in the outer copies we jump, unseen, to the same spot in the middle one.
 */
export function BookCarousel({
  books,
  center = (books.length - 1) / 2,
  label,
  bleed = true,
}: {
  books: CarouselBook[];
  /** Index to open on; defaults to the middle. */
  center?: number;
  label: string;
  /** Run edge to edge of the window (the default), or stay inside its container. */
  bleed?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const copy = () => el.scrollWidth / 3;
    const place = () => {
      // a centre of 4.5 means "between books 4 and 5"
      const mid = (i: number) => {
        const t = el.querySelector<HTMLElement>(`[data-copy="1"][data-i="${i}"]`);
        return t ? t.offsetLeft + t.offsetWidth / 2 : null;
      };
      const a = mid(Math.floor(center));
      const b = mid(Math.ceil(center));
      if (a !== null && b !== null) el.scrollLeft = (a + b) / 2 - el.clientWidth / 2;
    };
    place();
    setReady(true);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const settle = () => {
      const w = copy();
      if (el.scrollLeft < w * 0.5) el.scrollLeft += w;
      else if (el.scrollLeft > w * 1.5) el.scrollLeft -= w;
    };
    const onScroll = () => {
      clearTimeout(timer);
      timer = setTimeout(settle, 140);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", place);
    return () => {
      clearTimeout(timer);
      el.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", place);
    };
  }, [center]);

  const nudge = (dir: 1 | -1) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.7, behavior: "smooth" });
  };

  return (
    <div className={`relative ${bleed ? "mx-[calc(50%-50vw)]" : ""}`}>
      <div
        ref={ref}
        role="region"
        aria-label={label}
        tabIndex={0}
        className={`overflow-x-auto pb-3 [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-accent ${ready ? "opacity-100" : "opacity-0"} transition-opacity duration-300`}
      >
        <ol className="flex w-max gap-4 px-2">
          {[0, 1, 2].flatMap((c) =>
            books.map((b, i) => (
              <li
                key={`${c}-${i}`}
                data-copy={c}
                data-i={i}
                aria-hidden={c !== 1 || undefined}
                className="w-32 shrink-0 text-sm sm:w-36"
              >
                <BookBody b={b} />
              </li>
            )),
          )}
        </ol>
      </div>
      {([-1, 1] as const).map((d) => (
        <button
          key={d}
          type="button"
          onClick={() => nudge(d)}
          aria-label={d < 0 ? "Scroll left" : "Scroll right"}
          className={`absolute top-[38%] hidden size-11 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-surface/95 text-fg shadow-md hover:bg-page sm:flex ${d < 0 ? "left-3" : "right-3"}`}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={d < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} />
          </svg>
        </button>
      ))}
    </div>
  );
}

function BookBody({ b }: { b: CarouselBook }) {
  const body = (
    <>
      <Cover src={b.src} title={b.t} author={b.a} className="w-full text-[10px]" />
      <p className="mt-2 line-clamp-2 min-h-[2.5em] leading-tight text-fg" title={b.a ? `${b.t}, ${b.a}` : b.t}>
        <span className="font-semibold">{b.t}</span>
        {b.a && <span className="text-fg-muted"> {b.a}</span>}
      </p>
      {b.rating ? <div className="mt-1"><Stars value={b.rating} size={14} /></div> : null}
      <p className="mt-1 line-clamp-1 text-xs text-fg-muted" title={b.noteTitle}>
        {b.noteTitle ? <span className="cursor-help underline decoration-dotted underline-offset-2">{b.note}</span> : b.note}
        {b.noteTitle && <span className="sr-only">: {b.noteTitle}</span>}
      </p>
    </>
  );
  return b.href ? <Link href={b.href} className="block no-underline">{body}</Link> : body;
}
