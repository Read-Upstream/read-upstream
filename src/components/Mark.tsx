import type React from "react";
import { BRAND } from "@/design/brand";
/** The Read Upstream mark: a salmon heading upstream across an open book, over a current line. */
export function Mark({ size = 40, onInk = false, className = "" }: { size?: number; onInk?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden="true">
      {!onInk && <rect width="64" height="64" rx="12" fill={BRAND.ink} />}
      <path d="M32 20 C24 15 15 14.5 7 17 V44 C15 41.5 24 42 32 47 C40 42 49 41.5 57 44 V17 C49 14.5 40 15 32 20 Z" fill={BRAND.paper} />
      <path d="M32 20 V46" stroke={BRAND.ink} strokeWidth="2" strokeLinecap="round" />
      <g transform="translate(4 12)">
        <path d="M9 13 C11 9.5 15.5 7.6 21.5 7.2 C28.5 6.8 36 8.3 41.5 11.5 L50 6.5 L48 13 L50 19 L41.5 15.5 C36 18.5 28.5 19.6 21.5 19.1 C15.5 18.7 11 16.6 9 13 Z" fill={BRAND.salmon} />
        <circle cx="14.6" cy="12.3" r="1.5" fill={BRAND.paper} />
      </g>
      <g fill="none" stroke={BRAND.stream} strokeWidth="2.4" strokeLinecap="round">
        <path d="M11 35 C16 32.5 21 37.5 27 35" />
        <path d="M37 35 C42 32.5 47 37.5 53 35" />
      </g>
      <path d="M8 53 C15 50 22 56 32 53 S49 50 56 53" fill="none" stroke={BRAND.paper} strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/** Engraved current lines with one small salmon heading left (upstream). Decorative. */
export function Current({ className = "" }: { className?: string }) {
  const rows = Array.from({ length: 9 }, (_, i) => i);
  return (
    <svg viewBox="0 0 600 180" className={className} aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <g fill="none" stroke={BRAND.stream} strokeWidth="1.4" strokeLinecap="round">
        {rows.map((i) => {
          const y = 20 + i * 18;
          const a = 6 + (i % 3) * 2;
          const off = (i * 37) % 120;
          return (
            <path
              key={i}
              d={`M${-off} ${y} c 40 ${-a} 80 ${a} 120 0 s 80 ${-a} 120 0 s 80 ${a} 120 0 s 80 ${-a} 120 0 s 80 ${a} 120 0 s 80 ${-a} 120 0`}
              opacity={0.35 + (i % 4) * 0.15}
            />
          );
        })}
      </g>
      <g transform="translate(250 58) scale(1.6)" fill={BRAND.salmon} stroke={BRAND.paper} strokeWidth="2" paintOrder="stroke">
        <path d="M22 9.2 L27.5 3 L32.5 9.6 Z" />
        <path d="M9 14 C11 10.5 15.5 8.6 21.5 8.2 C28.5 7.8 36 9.3 41.5 12.5 L50 7.5 L48 14 L50 20 L41.5 16.5 C36 19.5 28.5 20.6 21.5 20.1 C15.5 19.7 11 17.6 9 14 Z" />
      </g>
    </svg>
  );
}

/**
 * Hero art: engraved current lines flowing down and to the left across the hero, with one salmon
 * swimming up and to the right against them. Sits behind the hero text (the parent must be relative).
 */
export function HeroCurrent() {
  const rows = Array.from({ length: 22 }, (_, i) => i);
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden [mask-image:linear-gradient(to_bottom,black_82%,transparent)]">
      <svg
        viewBox="0 0 1000 560"
        preserveAspectRatio="xMaxYMid slice"
        className="absolute inset-0 h-full w-full [mask-image:linear-gradient(to_bottom,transparent_62%,black_80%)] sm:[mask-image:linear-gradient(to_right,transparent_56%,black_74%)]"
      >
        <g transform="rotate(-28 760 300)" fill="none" stroke={BRAND.stream} strokeLinecap="round">
          <g className="flow" style={{ "--wave": 210, "--flow-time": "9s" } as React.CSSProperties}>
          {rows.map((i) => {
            const y = -60 + i * 32;
            const a = 5 + (i % 3) * 2;
            const off = (i * 53) % 140;
            let d = `M${-300 - off} ${y} c 35 ${-a} 70 ${a} 105 0`;
            for (let s = 0; s < 26; s++) d += ` s 70 ${s % 2 ? a : -a} 105 0`;
            return <path key={i} d={d} strokeWidth={i % 4 === 1 ? 1.9 : 1.3} opacity={0.35 + (i % 4) * 0.13} />;
          })}
          </g>
        </g>
      </svg>
      <svg
        viewBox="4 0 50 24"
        className="absolute bottom-[16%] right-[10%] w-28 -rotate-[28deg] -scale-x-100 sm:bottom-auto sm:right-[6%] sm:top-[38%] sm:w-40 lg:right-[4%] lg:w-56"
      >
        {/* Swimming: the body sways gently and the tail beats around the tail root (see .swim-* in globals.css). */}
        <g className="swim-drift">
        <g className="swim-body">
          {/* Paper outline first, salmon fill on top, so the moving tail never shows a seam at the body. */}
          {[{ fill: BRAND.paper, stroke: BRAND.paper, strokeWidth: 1.4 }, { fill: BRAND.salmon }].map((paint, i) => (
            <g key={i} {...paint} strokeLinejoin="round">
              <path className="swim-tail" d="M39.5 13 L50 7.5 L48 14 L50 20 L39.5 15.3 Z" />
              <path d="M22 9.2 L27.5 3 L32.5 9.6 Z" />
              <path d="M9 14 C11 10.5 15.5 8.6 21.5 8.2 C28.5 7.8 36 9.3 41.5 12.5 L42.6 14 L41.5 16.5 C36 19.5 28.5 20.6 21.5 20.1 C15.5 19.7 11 17.6 9 14 Z" />
            </g>
          ))}
          <circle cx="14.5" cy="13.4" r="1.2" fill={BRAND.paper} />
        </g>
        </g>
      </svg>
    </div>
  );
}
