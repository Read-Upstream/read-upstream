"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { Cover } from "@/components/Cover";
import { CoverBox } from "@/components/BookTile";
import { Stars } from "@/components/Stars";

/**
 * One book in the row. note: a short line under the title (a club, a list, "3 clubs").
 * noteTitle: the full detail behind the note, shown on hover (e.g. every club's name). href: where the book links.
 * rating: stars, 1 to 5 in half steps. extra: something to do with the book, under it (a Propose or Vote button).
 */
export type CarouselBook = {
  t: string;
  a: string;
  src: string | null;
  note?: string;
  noteTitle?: string;
  href?: string;
  rating?: number | null;
  extra?: ReactNode;
};

/**
 * The design system's book row: use it for every horizontal list of book covers. There is one way a book row
 * behaves, so it has no switches: it always runs the full width of the device (the window, or the screen of a
 * <DemoPhone>), and it always drifts slowly left on its own, like a current carrying the books past.
 * It opens centred on `center` (the best book; x.5 centres between two) and loops:
 * scroll far enough either way and you come back round to where you started.
 * It loops only when a book can never be on screen twice at once (the row is wider than the screen by at least a book).
 * A shorter row (three proposed books on a phone) is drawn once and simply scrolls, with no drift and no wraparound
 * (Jordan, 12 Dec: "a repeated cycle of proposed books ... I don't want that").
 * The drift stops while someone hovers, touches, scrolls or tabs into it, and for anyone who asks for less motion.
 * The list is drawn three times; when you settle in the outer copies we jump, unseen, to the same spot in the middle one.
 * Only the middle copy is read out and reached with Tab.
 * When every book fits on screen at once there's nothing to scroll: the books sit still in a row, lined up with the page text.
 */
export function BookCarousel({
  books,
  center = (books.length - 1) / 2,
  label,
}: {
  books: CarouselBook[];
  /** Index to open on; defaults to the middle. */
  center?: number;
  label: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  /** Every book fits on screen: draw them once, no loop, no drift, no arrows. */
  const [fits, setFits] = useState(false);
  /** Too few books to loop without one showing twice: draw them once, no loop, no drift (but it may still scroll). */
  const [once, setOnce] = useState(false);
  /** Drift waits until this time (performance.now()) after someone scrolls it themselves. */
  const restUntil = useRef(0);
  /** Set while drifting: holds the drift off for a few seconds (the arrow buttons sit outside the scroller). */
  const pauseDrift = useRef<() => void>(() => {});

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const item = el.querySelector<HTMLElement>("li");
      if (!item) return;
      const gap = 16; // gap-4
      const row = books.length * (item.offsetWidth + gap) + gap;
      setFits(row <= el.clientWidth);
      setOnce(row < el.clientWidth + item.offsetWidth + gap);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [books.length]);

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
    if (once) el.scrollLeft = 0;
    else place();
    setReady(true);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const settle = () => {
      if (once) return;
      const w = copy();
      if (el.scrollLeft < w * 0.5) el.scrollLeft += w;
      else if (el.scrollLeft > w * 1.5) el.scrollLeft -= w;
    };
    const onScroll = () => {
      clearTimeout(timer);
      timer = setTimeout(settle, 140);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    const onResize = () => {
      if (!once) place();
    };
    window.addEventListener("resize", onResize);
    return () => {
      clearTimeout(timer);
      el.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, [center, once]);

  useEffect(() => {
    const el = ref.current;
    if (!el || !ready || once) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const SPEED = 18; // pixels a second: slow enough to read the titles going by
    let pos = el.scrollLeft;
    let last = 0;
    let held = false;
    let raf = 0;
    const tick = (now: number) => {
      const dt = last ? Math.min(now - last, 100) / 1000 : 0;
      last = now;
      if (held || now < restUntil.current) {
        pos = el.scrollLeft;
      } else {
        pos += SPEED * dt;
        const w = el.scrollWidth / 3;
        if (pos > w * 1.5) pos -= w;
        el.scrollLeft = pos;
      }
      raf = requestAnimationFrame(tick);
    };
    const hold = () => { held = true; };
    const release = () => { held = false; restUntil.current = performance.now() + 2500; };
    const pause = () => { restUntil.current = performance.now() + 4000; };
    pauseDrift.current = pause;
    el.addEventListener("pointerenter", hold);
    el.addEventListener("pointerleave", release);
    el.addEventListener("focusin", hold);
    el.addEventListener("focusout", release);
    el.addEventListener("touchstart", pause, { passive: true });
    el.addEventListener("wheel", pause, { passive: true });
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      pauseDrift.current = () => {};
      el.removeEventListener("pointerenter", hold);
      el.removeEventListener("pointerleave", release);
      el.removeEventListener("focusin", hold);
      el.removeEventListener("focusout", release);
      el.removeEventListener("touchstart", pause);
      el.removeEventListener("wheel", pause);
    };
  }, [ready, once]);

  // Tab visits each book once: links and buttons in the two extra copies leave the tab order, but can still be
  // clicked and tapped (inert would stop that). No dependencies: a new render can bring new buttons.
  useEffect(() => {
    const extra = ref.current?.querySelectorAll<HTMLElement>('li[aria-hidden="true"] :is(a, button, input, select, textarea)');
    extra?.forEach((control) => { control.tabIndex = -1; });
  });

  const nudge = (dir: 1 | -1) => {
    const el = ref.current;
    pauseDrift.current();
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.7, behavior: "smooth" });
  };

  return (
    // Edge to edge of the device: --device-w is the window (100vw) on the site and the phone's screen inside <DemoPhone>.
    <div className="relative mx-[calc(50%-var(--device-w,100vw)/2)]">
      {/* relative: hidden screen-reader text in a book (absolutely placed) stays inside the scroller. Without it, it
          hung off the right of the page, so phones could scroll sideways past the content (Jordan, 16 Dec). */}
      <div
        ref={ref}
        role="region"
        aria-label={label}
        tabIndex={0}
        className={`relative overflow-x-auto pb-3 [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-accent ${ready ? "opacity-100" : "opacity-0"} transition-opacity duration-300`}
      >
        {/* Edge to edge but only a few books: start them where the page's text starts, not at the window's edge. */}
        <ol className={`flex w-max gap-4 ${once ? "pr-2 pl-[max(1rem,calc((var(--device-w,100vw)_-_var(--container-page))_/_2_+_1rem))]" : "px-2"}`}>
          {(once ? [1] : [0, 1, 2]).flatMap((c) =>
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
          className={`absolute top-[38%] hidden size-11 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-surface/95 text-fg shadow-md hover:bg-page ${fits ? "" : "sm:flex"} ${d < 0 ? "left-3" : "right-3"}`}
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
      {/* Every cover sits on one baseline, the bottom of a 2:3 box, so the text under square and wide
          covers lines up with the rest of the row. */}
      <CoverBox className="w-full">
        <Cover src={b.src} title={b.t} author={b.a} className="w-full" />
      </CoverBox>
      <p className="mt-2 line-clamp-2 min-h-[2.5em] leading-tight text-fg" title={b.a ? `${b.t}, ${b.a}` : b.t}>
        <span className="font-semibold">{b.t}</span>
        {b.a && <span className="text-fg-muted"> {b.a}</span>}
      </p>
      {b.rating ? <div className="mt-1"><Stars value={b.rating} size={14} /></div> : null}
      {b.note ? (
        <p className="mt-1 line-clamp-1 text-xs text-fg-muted" title={b.noteTitle}>
          {b.noteTitle ? <span className="cursor-help underline decoration-dotted underline-offset-2">{b.note}</span> : b.note}
          {b.noteTitle && <span className="sr-only">: {b.noteTitle}</span>}
        </p>
      ) : null}
    </>
  );
  const linked = b.href ? <Link href={b.href} className="block no-underline">{body}</Link> : body;
  return b.extra ? (
    <>
      {linked}
      <div className="mt-2">{b.extra}</div>
    </>
  ) : (
    linked
  );
}
