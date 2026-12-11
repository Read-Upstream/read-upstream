/**
 * One icon for each of the 12 genres in src/lib/genres.ts, in the house style: ink line drawings with one
 * salmon accent (see Icons.tsx). Drawn on a 24-unit grid so they stay clear at tag size, and scale up cleanly.
 * Use <GenreTag> wherever a genre is named, so every genre on the site reads the same way.
 */
import type { ReactNode } from "react";
import { genreLabel, type GenreCode } from "@/lib/genres";

const SALMON = "var(--accent)";

function Svg({ className = "size-5", label, children }: { className?: string; label?: string; children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {children}
    </svg>
  );
}

const GLYPHS: Record<GenreCode, ReactNode> = {
  // Literary fiction: a quill.
  L: (
    <>
      <path d="M19.5 3 C13.5 4 8.5 8.5 7.5 15 L9 16.2 C14.5 13.5 18 9 19.5 3 Z" />
      <path d="M17 6 C13.5 8.5 11 11.5 9 15" strokeWidth="1.1" />
      <path d="M7.5 15 L5 20.5" stroke={SALMON} strokeWidth="1.8" />
      <path d="M4 21 h10" />
    </>
  ),
  // Sci-fi and fantasy: a ringed planet and a salmon star.
  S: (
    <>
      <circle cx="11" cy="13.5" r="5.5" />
      <ellipse cx="11" cy="13.5" rx="9.5" ry="2.8" transform="rotate(-18 11 13.5)" />
      <path d="M19 1.8 L19.8 3.7 L21.7 4.5 L19.8 5.3 L19 7.2 L18.2 5.3 L16.3 4.5 L18.2 3.7 Z" fill={SALMON} stroke="none" />
    </>
  ),
  // Mystery and thriller: a magnifying glass.
  M: (
    <>
      <circle cx="10" cy="10" r="6" />
      <path d="M14.5 14.5 L20.5 20.5" strokeWidth="2.4" />
      <path d="M6.8 9.2 C7.1 7.6 8.3 6.6 9.8 6.4" stroke={SALMON} strokeWidth="1.6" />
    </>
  ),
  // Historical fiction: an hourglass, the sand in salmon.
  H: (
    <>
      <path d="M6 3 h12 M6 21 h12" />
      <path d="M7.5 3 C7.5 8 12 9.5 12 12 C12 14.5 7.5 16 7.5 21 M16.5 3 C16.5 8 12 9.5 12 12 C12 14.5 16.5 16 16.5 21" />
      <path d="M9 20.2 C9.5 18 11 16.8 12 16.4 C13 16.8 14.5 18 15 20.2 Z" fill={SALMON} stroke="none" />
      <path d="M12 12 v3.5" stroke={SALMON} strokeWidth="1" />
    </>
  ),
  // Kids: a kite with salmon bows on its tail.
  K: (
    <>
      <path d="M14.5 2 L20.5 8.5 L14.5 16.5 L8.5 8.5 Z" />
      <path d="M8.5 8.5 h12 M14.5 2 v14.5" strokeWidth="1.1" />
      <path d="M14.5 16.5 C13.5 19 11 18 9.8 19.8 C8.8 21.3 6.5 20.8 4.5 22" />
      <circle cx="11.6" cy="18.4" r="1.1" fill={SALMON} stroke="none" />
      <circle cx="7.6" cy="21" r="1.1" fill={SALMON} stroke="none" />
    </>
  ),
  // Middle grade and YA: a school backpack.
  Y: (
    <>
      <path d="M6 9.5 C6 6.5 8.5 4.8 12 4.8 C15.5 4.8 18 6.5 18 9.5 V20 C18 20.6 17.6 21 17 21 H7 C6.4 21 6 20.6 6 20 Z" />
      <path d="M10 4.9 V3 h4 v1.9" />
      <path d="M6 11.5 h12" strokeWidth="1.1" />
      <rect x="8.5" y="14" width="7" height="4.5" rx="0.8" fill={SALMON} stroke={SALMON} strokeWidth="1" />
    </>
  ),
  // History and current affairs: a newspaper.
  T: (
    <>
      <path d="M4 5 h13 v14 c0 1.1 .9 2 2 2 H6 C4.9 21 4 20.1 4 19 Z" />
      <path d="M17 9 h3 v10 c0 1.1 -.9 2 -2 2" />
      <path d="M7 8.5 h7" stroke={SALMON} strokeWidth="2.2" />
      <path d="M7 12.5 h7 M7 15.5 h7 M7 18.5 h4" strokeWidth="1.1" />
    </>
  ),
  // Biography and memoir: a framed portrait.
  B: (
    <>
      <rect x="4.5" y="3.5" width="15" height="17.5" rx="1.5" />
      <circle cx="12" cy="10" r="3" />
      <path d="M7.5 18.5 C7.5 15.5 9.5 14 12 14 C14.5 14 16.5 15.5 16.5 18.5" />
      <path d="M9.5 3.5 L12 1.5 L14.5 3.5" stroke={SALMON} strokeWidth="1.6" />
    </>
  ),
  // Science: a flask, the liquid in salmon.
  C: (
    <>
      <path d="M9 3 h6" />
      <path d="M10.3 3 V9 L4.9 18.8 C4.3 19.9 5.1 21 6.3 21 H17.7 C18.9 21 19.7 19.9 19.1 18.8 L13.7 9 V3" />
      <path d="M7.4 15.3 H16.6 L18.3 18.6 C18.6 19.3 18.2 19.8 17.5 19.8 H6.5 C5.8 19.8 5.4 19.3 5.7 18.6 Z" fill={SALMON} stroke="none" />
      <circle cx="11" cy="12.3" r="0.8" />
      <circle cx="13.2" cy="10.6" r="0.6" />
    </>
  ),
  // Ideas and religion: a candle, the flame in salmon.
  I: (
    <>
      <rect x="9" y="11.5" width="6" height="8.5" rx="0.6" />
      <path d="M6 21 h12" />
      <path d="M12 11.5 V10" />
      <path d="M12 2.5 C13.9 4.8 14.3 6.3 14.3 7.4 C14.3 8.8 13.3 9.7 12 9.7 C10.7 9.7 9.7 8.8 9.7 7.4 C9.7 6.3 10.1 4.8 12 2.5 Z" fill={SALMON} stroke="none" />
      <path d="M15 13.5 v2" strokeWidth="1.1" />
    </>
  ),
  // Practical and family: a house with a salmon door.
  P: (
    <>
      <path d="M3 11 L12 3.5 L21 11" />
      <path d="M5.5 9.3 V20.5 H18.5 V9.3" />
      <path d="M16 6.4 V4 h2 v4.1" />
      <path d="M10 20.5 V15 C10 14.4 10.4 14 11 14 H13 C13.6 14 14 14.4 14 15 V20.5 Z" fill={SALMON} stroke={SALMON} strokeWidth="1" />
    </>
  ),
  // Poetry, drama and myth: a lyre, the strings in salmon.
  V: (
    <>
      <path d="M8 15.5 h8 l-1 5 h-6 Z" />
      <path d="M8.6 15.5 C5 12.5 5 7.5 7.5 4 M15.4 15.5 C19 12.5 19 7.5 16.5 4" />
      <path d="M6.3 7 H17.7" />
      <path d="M10.3 7 V15.5 M12 7 V15.5 M13.7 7 V15.5" stroke={SALMON} strokeWidth="1" />
    </>
  ),
};

const isGenre = (code: string): code is GenreCode => code in GLYPHS;

/** A genre's icon. Decorative unless a label is passed; it takes the text colour around it. */
export function GenreIcon({ code, className, label }: { code: string; className?: string; label?: string }) {
  if (!isGenre(code)) return null;
  return <Svg className={className} label={label}>{GLYPHS[code]}</Svg>;
}

/** A genre as a tag: its icon and its name. The one way a genre is shown on the site. */
export function GenreTag({ code, className = "" }: { code: string; className?: string }) {
  if (!isGenre(code)) return null;
  return (
    <span className={`genre-tag ${className}`}>
      <GenreIcon code={code} className="size-4 shrink-0" />
      {genreLabel(code)}
    </span>
  );
}

/** A row of genre tags, with an optional label on its own line above (e.g. a club's "Mostly reads:"). */
export function GenreTags({ codes, label, className = "" }: { codes: string[]; label?: string; className?: string }) {
  const known = codes.filter(isGenre);
  if (!known.length) return null;
  return (
    <div className={className}>
      {label && <p className="text-sm text-fg-muted">{label}</p>}
      <ul className={`flex flex-wrap items-center gap-1.5 ${label ? "mt-1" : ""}`}>
        {known.map((c) => (
          <li key={c}><GenreTag code={c} /></li>
        ))}
      </ul>
    </div>
  );
}
