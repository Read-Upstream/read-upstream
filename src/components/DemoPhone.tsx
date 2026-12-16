import type { ReactNode } from "react";

/**
 * The one demo phone. Every phone mockup on the site uses this, so they all share one size.
 *
 * Put the real page component inside, not a drawn copy of it, so the demo changes when the
 * app does. The screen lays its contents out at a real phone width (375 CSS px) and shrinks
 * them to fit the frame, so the page shows its phone layout even on a wide screen.
 *
 * Look, don't touch: the contents are `inert`, so buttons, links and fields can't be clicked,
 * focused or typed in, and screen readers skip them. The screen itself still scrolls with a
 * wheel, a finger or the arrow keys (it takes focus), and `label` tells screen readers what it shows.
 *
 * The screen sets --device-w, so anything that runs "edge to edge of the device" (the book row)
 * runs edge to edge of the phone's screen here, and of the window everywhere else.
 */
export const DEMO_PHONE = {
  /** Width of the outer frame, borders included. */
  width: 320,
  /** Height of the screen inside the frame. */
  screenHeight: 620,
  /** The phone width the contents are laid out at, before they are scaled to fit. */
  viewport: 375,
  bezel: 10,
} as const;

const SCREEN_W = DEMO_PHONE.width - DEMO_PHONE.bezel * 2;
const SCALE = SCREEN_W / DEMO_PHONE.viewport;

export function DemoPhone({ label, children, className = "" }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div
      className={`max-w-full shrink-0 overflow-hidden rounded-device border-fg bg-band shadow-lg ${className}`}
      style={{ width: DEMO_PHONE.width, borderWidth: DEMO_PHONE.bezel }}
    >
      <div className="relative overflow-hidden rounded-screen bg-page" style={{ height: DEMO_PHONE.screenHeight }}>
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex h-8 justify-center bg-page pt-2" aria-hidden="true">
          <span className="h-5 w-24 rounded-full bg-band" />
        </div>
        <div
          role="region"
          aria-label={label}
          tabIndex={0}
          className="h-full overflow-y-auto overscroll-contain [scrollbar-width:none] focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-accent [&::-webkit-scrollbar]:hidden"
        >
          <div inert className="@container pt-8 text-left" style={{ width: DEMO_PHONE.viewport, zoom: SCALE, ["--device-w" as string]: `${DEMO_PHONE.viewport}px` }}>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
