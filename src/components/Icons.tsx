/**
 * Read Upstream iconography: engraved-line drawings in ink with one salmon accent,
 * matching the woodcut current lines and the mark. Decorative unless a label is passed.
 */
import type { ReactNode } from "react";

const INK = "#1E2E3A";
const SALMON = "#D9826A";
const STREAM = "#7A8A92";

type P = { className?: string; label?: string };

function Svg({ className = "size-12", label, children }: P & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 48 48"
      className={className}
      fill="none"
      stroke={INK}
      strokeWidth="1.6"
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

/** Small salmon, facing left (upstream). x,y is the nose; s scales from a 20-unit body. */
export function FishGlyph({ x, y, s = 1, rotate = 0 }: { x: number; y: number; s?: number; rotate?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${s})`} fill={SALMON} stroke="none">
      <path d="M0 0 C2 -3 6 -4 10 -4 C13 -4 15.5 -3 17 -1.6 L21 -4 L20 0 L21 4 L17 1.6 C15.5 3 13 4 10 4 C6 4 2 3 0 0 Z" />
      <path d="M8 -3.8 L10.5 -6.4 L12.5 -3.7 Z" />
    </g>
  );
}

/** A few engraved current lines, for use inside icons. */
function Ripples({ y = 40, x1 = 6, x2 = 42 }: { y?: number; x1?: number; x2?: number }) {
  const w = (x2 - x1) / 4;
  return (
    <path
      d={`M${x1} ${y} q ${w / 2} -2 ${w} 0 t ${w} 0 t ${w} 0 t ${w} 0`}
      stroke={STREAM}
      strokeWidth="1.3"
    />
  );
}

export function IconPhone(p: P) {
  return (
    <Svg {...p}>
      <rect x="15" y="5" width="18" height="34" rx="3.5" />
      <path d="M21 9 h6" />
      {/* the feed: lines pulling down */}
      <path d="M19 15 h10 M19 19 h10 M19 23 h7 M19 27 h10 M19 31 h5" stroke={STREAM} strokeWidth="1.3" />
      <Ripples y={44} x1={10} x2={38} />
    </Svg>
  );
}

export function IconClock(p: P) {
  return (
    <Svg {...p}>
      <circle cx="24" cy="22" r="15" />
      <path d="M24 12 V22 L31 26" />
      <path d="M24 7 v2 M24 35 v2 M9 22 h2 M37 22 h2" strokeWidth="1.3" />
      <circle cx="24" cy="22" r="1.4" fill={SALMON} stroke="none" />
      <Ripples y={43} x1={10} x2={38} />
    </Svg>
  );
}

export function IconOpenBook(p: P) {
  return (
    <Svg {...p}>
      <path d="M24 14 C18 10 11 9.5 5 11.5 V34 C11 32 18 32.5 24 36 C30 32.5 37 32 43 34 V11.5 C37 9.5 30 10 24 14 Z" />
      <path d="M24 14 V36" />
      <path d="M9 17 c4 -1 8 -1 11 1 M9 22 c4 -1 8 -1 11 1 M28 18 c3 -2 7 -2 11 -1 M28 23 c3 -2 7 -2 11 -1" stroke={STREAM} strokeWidth="1.2" />
      <FishGlyph x={14} y={28} s={0.75} rotate={-12} />
      <Ripples y={42} />
    </Svg>
  );
}

/** A stack of books with spines: the book lists. */
export function IconLists(p: P) {
  return (
    <Svg {...p}>
      <rect x="8" y="30" width="32" height="7" rx="1" />
      <rect x="11" y="22" width="27" height="8" rx="1" />
      <rect x="9" y="15" width="29" height="7" rx="1" transform="rotate(-4 23 18)" />
      <path d="M14 30 v7 M16 22 v8 M13.5 15.5 v7" strokeWidth="1.2" />
      <path d="M33 22 v8" stroke={SALMON} strokeWidth="2.4" />
      <path d="M30 6 l1.6 3.3 3.6 .5 -2.6 2.5 .6 3.6 -3.2 -1.7 -3.2 1.7 .6 -3.6 -2.6 -2.5 3.6 -.5 Z" fill={SALMON} stroke="none" />
      <Ripples y={43} />
    </Svg>
  );
}

/** A lamp over a table: one evening a month. */
export function IconEvening(p: P) {
  return (
    <Svg {...p}>
      <path d="M33 7 a8 8 0 1 0 6 13 a6.5 6.5 0 1 1 -6 -13 Z" fill={SALMON} stroke="none" />
      <path d="M17 8 V14 M11 22 L17 14 L23 22 Z" />
      <path d="M14 25 h6" stroke={SALMON} strokeWidth="2" />
      <path d="M6 32 H42 M11 32 V40 M37 32 V40" />
      <path d="M26 31 C26 28 31 27 34 28 C37 27 41 28 41 31" strokeWidth="1.3" />
    </Svg>
  );
}

/** Three heads around a book: a few friends. */
export function IconFriends(p: P) {
  return (
    <Svg {...p}>
      <circle cx="12" cy="15" r="4.5" />
      <circle cx="24" cy="11" r="4.5" />
      <circle cx="36" cy="15" r="4.5" />
      <path d="M5 30 c0 -5 3 -8 7 -8 c2 0 3.5 .6 4.6 1.6 M43 30 c0 -5 -3 -8 -7 -8 c-2 0 -3.5 .6 -4.6 1.6 M16 26 c0 -5 3.5 -8 8 -8 s8 3 8 8" />
      <path d="M24 33 C20 30.5 15 30 11 31.5 V40 C15 38.5 20 39 24 41 C28 39 33 38.5 37 40 V31.5 C33 30 28 30.5 24 33 Z" fill="#F6F1E7" />
      <path d="M24 33 V41" />
      <path d="M24 33 v8" stroke={SALMON} strokeWidth="1.6" />
    </Svg>
  );
}

/** A parent and a kid reading. */
export function IconExample(p: P) {
  return (
    <Svg {...p}>
      <circle cx="16" cy="10" r="5" />
      <circle cx="33" cy="18" r="3.8" />
      <path d="M7 40 V27 c0 -6 4 -10 9 -10 s9 4 9 10 V40" />
      <path d="M27 40 V31 c0 -4 2.6 -7 6 -7 s6 3 6 7 V40" />
      <path d="M11 27 l5 -2 5 2 v6 l-5 -2 -5 2 Z" fill={SALMON} stroke={SALMON} strokeWidth="1" />
      <path d="M29.5 31 l3.5 -1.4 3.5 1.4 v4.4 l-3.5 -1.4 -3.5 1.4 Z" fill={SALMON} stroke={SALMON} strokeWidth="1" />
      <Ripples y={44} />
    </Svg>
  );
}

/** A format: a round table with turns. */
export function IconFormat(p: P) {
  return (
    <Svg {...p}>
      <circle cx="24" cy="24" r="9" />
      <circle cx="24" cy="7" r="3" />
      <circle cx="40" cy="24" r="3" />
      <circle cx="24" cy="41" r="3" />
      <circle cx="8" cy="24" r="3" />
      <path d="M33 11 a17 17 0 0 1 4 5" stroke={SALMON} strokeWidth="1.8" />
      <path d="M37 16 l.2 -3.6 -3.4 1.4" stroke={SALMON} strokeWidth="1.8" />
      <path d="M21 23 l3 -2 3 2 v4 l-3 -2 -3 2 Z" fill={INK} stroke="none" />
    </Svg>
  );
}

/** A pennant on a page: your chapter's page. */
export function IconChapter(p: P) {
  return (
    <Svg {...p}>
      <rect x="9" y="6" width="30" height="36" rx="2" />
      <path d="M15 13 V27" />
      <path d="M15 13 H28 L25 16.5 L28 20 H15" fill={SALMON} stroke={SALMON} strokeWidth="1.2" />
      <path d="M15 32 h18 M15 36 h12" stroke={STREAM} strokeWidth="1.3" />
    </Svg>
  );
}

/** A phone with stars and a pencil line: the meeting record. */
export function IconRecord(p: P) {
  return (
    <Svg {...p}>
      <rect x="13" y="5" width="22" height="38" rx="3.5" />
      <path d="M21 9 h6" />
      {[17, 21.5, 26, 30.5].map((x, i) => (
        <path
          key={x}
          d={`M${x} 15 l1 2 2.2 .3 -1.6 1.5 .4 2.2 -2 -1 -2 1 .4 -2.2 -1.6 -1.5 2.2 -.3 Z`}
          fill={i < 3 ? SALMON : "none"}
          stroke={SALMON}
          strokeWidth="0.8"
        />
      ))}
      <path d="M17 27 h14 M17 31 h14 M17 35 h9" stroke={STREAM} strokeWidth="1.3" />
    </Svg>
  );
}

/** A section divider: a few engraved current lines with one small fish heading upstream. */
export function CurrentDivider({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 40" className={`h-10 w-full max-w-md ${className}`} aria-hidden="true" preserveAspectRatio="xMidYMid meet">
      <g fill="none" stroke={STREAM} strokeWidth="1.2" strokeLinecap="round">
        <path d="M10 20 q 25 -6 50 0 t 50 0 t 50 0 t 50 0 M250 20 q 25 -6 50 0 t 50 0 t 40 0" opacity=".7" />
        <path d="M40 30 q 25 -5 50 0 t 50 0 t 50 0 t 50 0 t 50 0 t 50 0" opacity=".4" />
        <path d="M70 10 q 20 -4 40 0 t 40 0 t 40 0 t 40 0 t 40 0" opacity=".35" />
      </g>
      <FishGlyph x={186} y={18} s={1.3} />
    </svg>
  );
}
