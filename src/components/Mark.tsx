/** The Read Upstream mark: a salmon heading upstream over an open book whose lower pages are current lines. */
export function Mark({ size = 40, onInk = false, className = "" }: { size?: number; onInk?: boolean; className?: string }) {
  const line = onInk ? "#F6F1E7" : "#1E2E3A";
  const halo = onInk ? "#1E2E3A" : "#F6F1E7";
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden="true">
      <g fill="none" stroke={line} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M32 28 C24 22.5 14 22 5 25 V38" />
        <path d="M32 28 C40 22.5 50 22 59 25 V38" />
        <path d="M32 28 V39" />
        <path d="M5 43 C13 39 21 47 32 43 S51 39 59 43" />
        <path d="M11 51 C18 47.5 25 54.5 32 51 S46 47.5 53 51" />
        <path d="M19 58.5 C24 56 28 61 32 58.5 S40 56 45 58.5" />
      </g>
      <g stroke={halo} strokeWidth="2.2" strokeLinejoin="round" paintOrder="stroke" fill="#D9826A">
        <path d="M22 9.2 L27.5 3 L32.5 9.6 Z" />
        <path d="M9 14 C11 10.5 15.5 8.6 21.5 8.2 C28.5 7.8 36 9.3 41.5 12.5 L50 7.5 L48 14 L50 20 L41.5 16.5 C36 19.5 28.5 20.6 21.5 20.1 C15.5 19.7 11 17.6 9 14 Z" />
      </g>
      <circle cx="14.6" cy="13.3" r="1.4" fill={halo} />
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
