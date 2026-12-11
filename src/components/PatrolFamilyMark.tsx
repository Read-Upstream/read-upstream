/** Patrol Family's mark (three rising chevrons), drawn in the text colour so it suits both themes. Only on My Events → Connected apps. */
export function PatrolFamilyMark({ size = 40, className = "" }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} fill="none" className={className} role="img" aria-label="Patrol Family">
      <g stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M11 20 L24 9 L37 20" />
        <path d="M11 29 L24 18 L37 29" />
        <path d="M11 38 L24 27 L37 38" />
      </g>
    </svg>
  );
}
