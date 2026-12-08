/** The Read Upstream mark: a salmon heading upstream across an open book, over a current line. */
export function Mark({ size = 40, onInk = false, className = "" }: { size?: number; onInk?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden="true">
      {!onInk && <rect width="64" height="64" rx="12" fill="#1E2E3A" />}
      <path d="M32 20 C24 15 15 14.5 7 17 V44 C15 41.5 24 42 32 47 C40 42 49 41.5 57 44 V17 C49 14.5 40 15 32 20 Z" fill="#F6F1E7" />
      <path d="M32 20 V46" stroke="#1E2E3A" strokeWidth="2" strokeLinecap="round" />
      <g transform="translate(4 12)">
        <path d="M9 13 C11 9.5 15.5 7.6 21.5 7.2 C28.5 6.8 36 8.3 41.5 11.5 L50 6.5 L48 13 L50 19 L41.5 15.5 C36 18.5 28.5 19.6 21.5 19.1 C15.5 18.7 11 16.6 9 13 Z" fill="#D9826A" />
        <circle cx="14.6" cy="12.3" r="1.5" fill="#F6F1E7" />
      </g>
      <g fill="none" stroke="#7A8A92" strokeWidth="2.4" strokeLinecap="round">
        <path d="M11 35 C16 32.5 21 37.5 27 35" />
        <path d="M37 35 C42 32.5 47 37.5 53 35" />
      </g>
      <path d="M8 53 C15 50 22 56 32 53 S49 50 56 53" fill="none" stroke="#F6F1E7" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/** Engraved current lines with one small salmon heading left (upstream). Decorative. */
export function Current({ className = "" }: { className?: string }) {
  const rows = Array.from({ length: 9 }, (_, i) => i);
  return (
    <svg viewBox="0 0 600 180" className={className} aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <g fill="none" stroke="#7A8A92" strokeWidth="1.4" strokeLinecap="round">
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
      <g transform="translate(250 58) scale(1.6)" fill="#D9826A" stroke="#F6F1E7" strokeWidth="2" paintOrder="stroke">
        <path d="M22 9.2 L27.5 3 L32.5 9.6 Z" />
        <path d="M9 14 C11 10.5 15.5 8.6 21.5 8.2 C28.5 7.8 36 9.3 41.5 12.5 L50 7.5 L48 14 L50 20 L41.5 16.5 C36 19.5 28.5 20.6 21.5 20.1 C15.5 19.7 11 17.6 9 14 Z" />
      </g>
    </svg>
  );
}

/**
 * Full-width current band for the homepage. The waves are drawn very wide and scaled by height,
 * so any screen width shows their full height (only the sides are trimmed). The fish is its own
 * element, centred and sized independently, so it is never clipped.
 */
export function CurrentBand({ className = "" }: { className?: string }) {
  const rows = Array.from({ length: 9 }, (_, i) => i);
  const segs = 28; // 28 x 120 = 3360 wide, enough for ultra-wide screens
  return (
    <div aria-hidden="true" className={`pointer-events-none relative overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,black_18%,black_78%,transparent)] ${className}`}>
      <svg viewBox="0 0 3200 180" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
        <g fill="none" stroke="#7A8A92" strokeWidth="1.4" strokeLinecap="round" vectorEffect="non-scaling-stroke">
          {rows.map((i) => {
            const y = 20 + i * 18;
            const a = 6 + (i % 3) * 2;
            const off = (i * 37) % 120;
            let d = `M${-120 - off} ${y} c 40 ${-a} 80 ${a} 120 0`;
            for (let s = 0; s < segs; s++) d += ` s 80 ${s % 2 ? a : -a} 120 0`;
            return <path key={i} d={d} opacity={0.3 + (i % 4) * 0.13} vectorEffect="non-scaling-stroke" />;
          })}
        </g>
      </svg>
      <svg
        viewBox="6 0 47 23"
        className="absolute left-1/2 top-[34%] w-36 -translate-x-1/2 -translate-y-1/2 sm:w-48 lg:w-56"
      >
        <g fill="#D9826A" stroke="#F6F1E7" strokeWidth="1.2" paintOrder="stroke" strokeLinejoin="round">
          <path d="M22 9.2 L27.5 3 L32.5 9.6 Z" />
          <path d="M9 14 C11 10.5 15.5 8.6 21.5 8.2 C28.5 7.8 36 9.3 41.5 12.5 L50 7.5 L48 14 L50 20 L41.5 16.5 C36 19.5 28.5 20.6 21.5 20.1 C15.5 19.7 11 17.6 9 14 Z" />
        </g>
      </svg>
    </div>
  );
}
