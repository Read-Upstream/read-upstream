/**
 * Read Upstream iconography: engraved-line drawings in ink with one salmon accent,
 * matching the woodcut current lines and the mark. Decorative unless a label is passed.
 */
import type { ReactNode } from "react";

const INK = "var(--fg)";
const SALMON = "var(--accent)";
const STREAM = "var(--illustration)";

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

/** Three heads around a book: a few friends. */
export function IconFriends(p: P) {
  return (
    <Svg {...p}>
      <circle cx="12" cy="15" r="4.5" />
      <circle cx="24" cy="11" r="4.5" />
      <circle cx="36" cy="15" r="4.5" />
      <path d="M5 30 c0 -5 3 -8 7 -8 c2 0 3.5 .6 4.6 1.6 M43 30 c0 -5 -3 -8 -7 -8 c-2 0 -3.5 .6 -4.6 1.6 M16 26 c0 -5 3.5 -8 8 -8 s8 3 8 8" />
      <path d="M24 33 C20 30.5 15 30 11 31.5 V40 C15 38.5 20 39 24 41 C28 39 33 38.5 37 40 V31.5 C33 30 28 30.5 24 33 Z" fill="var(--page)" />
      <path d="M24 33 V41" />
      <path d="M24 33 v8" stroke={SALMON} strokeWidth="1.6" />
    </Svg>
  );
}

/** Books stacked into rising steps, the tallest marked in salmon: growth over time. */
export function IconGrowth(p: P) {
  return (
    <Svg {...p}>
      <rect x="7" y="29" width="9" height="11" rx="1" />
      <rect x="19.5" y="21" width="9" height="19" rx="1" />
      <rect x="32" y="11" width="9" height="29" rx="1" />
      <path d="M7 33 h9 M19.5 25 h9 M19.5 36 h9" />
      <path d="M32 15 h9 M32 36 h9" />
      <path d="M32 19 h9 v3 h-9 Z" fill={SALMON} stroke={SALMON} strokeWidth="1" />
      <Ripples y={44} />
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
      <path d="M11 25 l5 2 5 -2 v6 l-5 2 -5 -2 Z" fill={SALMON} stroke={SALMON} strokeWidth="1" />
      <path d="M29.5 29.6 l3.5 1.4 3.5 -1.4 v4.4 l-3.5 1.4 -3.5 -1.4 Z" fill={SALMON} stroke={SALMON} strokeWidth="1" />
      <Ripples y={44} />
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

/** A five-point star centred on cx,cy with outer radius r. */
function starPath(cx: number, cy: number, r: number) {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    return `${(cx + rr * Math.cos(a)).toFixed(2)} ${(cy + rr * Math.sin(a)).toFixed(2)}`;
  });
  return `M${pts.join(" L")} Z`;
}

/** A phone with five stars and a few written lines: the meeting record. */
export function IconRecord(p: P) {
  return (
    <Svg {...p}>
      <rect x="8" y="4" width="32" height="40" rx="4" />
      <path d="M20.5 8 h7" />
      {[13.4, 18.7, 24, 29.3, 34.6].map((x, i) => (
        <path key={x} d={starPath(x, 17, 2.4)} fill={i < 4 ? SALMON : "none"} stroke={SALMON} strokeWidth="0.9" />
      ))}
      <path d="M14 26 h20 M14 30.5 h20 M14 35 h12" stroke={STREAM} strokeWidth="1.3" />
    </Svg>
  );
}

/** An open book facing up (spine dipping toward the reader), centred on cx, top at y. */
function UpBook({ cx, y, w = 7, fill = "var(--page)", stroke = INK }: { cx: number; y: number; w?: number; fill?: string; stroke?: string }) {
  const h = w * 0.85;
  const d = `M${cx} ${y + w * 0.22} C${cx - w * 0.3} ${y} ${cx - w * 0.7} ${y - w * 0.05} ${cx - w} ${y + w * 0.08} V${y + h} C${cx - w * 0.7} ${y + h - w * 0.12} ${cx - w * 0.3} ${y + h - w * 0.07} ${cx} ${y + h + w * 0.14} C${cx + w * 0.3} ${y + h - w * 0.07} ${cx + w * 0.7} ${y + h - w * 0.12} ${cx + w} ${y + h} V${y + w * 0.08} C${cx + w * 0.7} ${y - w * 0.05} ${cx + w * 0.3} ${y} ${cx} ${y + w * 0.22} Z`;
  return (
    <g>
      <path d={d} fill={fill} stroke={stroke} strokeWidth="1.3" />
      <path d={`M${cx} ${y + w * 0.22} V${y + h + w * 0.14}`} stroke={stroke} strokeWidth="1.1" />
    </g>
  );
}

/**
 * People seated in a circle, seen from above, facing each other: a head toward the centre
 * and shoulders behind it. `lit` marks one person in salmon (the one speaking).
 */
function Circle({ n = 5, r = 15, cx = 24, cy = 25, lit = -1 }: { n?: number; r?: number; cx?: number; cy?: number; lit?: number }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r - 5.5} fill="var(--surface)" stroke={STREAM} strokeWidth="1.1" />
      {Array.from({ length: n }, (_, i) => {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
        const hx = cx + r * Math.cos(a), hy = cy + r * Math.sin(a);
        const sr = r + 3.6, w = 0.42;
        const x1 = cx + sr * Math.cos(a - w), y1 = cy + sr * Math.sin(a - w);
        const x2 = cx + sr * Math.cos(a + w), y2 = cy + sr * Math.sin(a + w);
        const on = i === lit;
        return (
          <g key={i}>
            <path d={`M${x1.toFixed(2)} ${y1.toFixed(2)} A${sr} ${sr} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`} strokeWidth="2.2" stroke={on ? SALMON : INK} />
            <circle cx={hx.toFixed(2)} cy={hy.toFixed(2)} r="2.6" fill={on ? SALMON : "var(--page)"} stroke={on ? SALMON : INK} />
          </g>
        );
      })}
    </g>
  );
}

/** One time per month: people in a circle around a book, with a calendar. */
export function IconMonthly(p: P) {
  return (
    <Svg {...p}>
      <Circle n={5} r={13} cx={21} cy={27} />
      <UpBook cx={21} y={23.5} w={5.5} />
      <rect x="35" y="3" width="11" height="11" rx="1.5" fill="var(--page)" />
      <path d="M35 6.8 h11" />
      <text x="40.5" y="12.6" fontSize="5.5" textAnchor="middle" fill={SALMON} stroke="none" fontWeight="700">1</text>
    </Svg>
  );
}

/** Format, step: each person rates the book and says their piece (one person lit, stars over them). */
export function IconRate(p: P) {
  return (
    <Svg {...p}>
      <Circle n={5} r={12} cx={24} cy={29} lit={0} />
      {[18, 24, 30].map((x) => (
        <path key={x} d={`M${x} 3 l1 2 2.2 .3 -1.6 1.5 .4 2.2 -2 -1 -2 1 .4 -2.2 -1.6 -1.5 2.2 -.3 Z`} fill={SALMON} stroke="none" />
      ))}
      <UpBook cx={24} y={26} w={4.5} />
    </Svg>
  );
}

/** Format, step: go round the circle until everyone is done. */
export function IconGoRound(p: P) {
  return (
    <Svg {...p}>
      <Circle n={5} r={11} cx={22} cy={25} />
      <path d="M34.9 9.7 A20 20 0 0 1 41.7 28.5" stroke={SALMON} strokeWidth="1.8" />
      <path d="M44.4 25.9 L41.7 28.5 L40 25.1" stroke={SALMON} strokeWidth="1.8" />
      <UpBook cx={22} y={22} w={4.2} />
    </Svg>
  );
}

/** Format, step: pick the next book and date together. */
export function IconPickNext(p: P) {
  return (
    <Svg {...p}>
      <rect x="6" y="9" width="17" height="17" rx="2" />
      <path d="M6 14 h17 M11 6.5 v5 M18 6.5 v5" />
      <rect x="15.5" y="18" width="4" height="4" fill={SALMON} stroke="none" />
      <UpBook cx={33} y={20} w={9} fill={SALMON} />
      <Ripples y={41} />
    </Svg>
  );
}

/** Start, step: a place, a day on the calendar, and a time. */
export function IconPlaceTime(p: P) {
  return (
    <Svg {...p}>
      <path d="M14 42 C14 42 4 31 4 22 a10 10 0 0 1 20 0 c0 9 -10 20 -10 20 Z" />
      <circle cx="14" cy="22" r="3.6" fill={SALMON} stroke="none" />
      <rect x="27" y="5" width="17" height="15" rx="2" />
      <path d="M27 9.5 h17 M31.5 3 v4 M39.5 3 v4" />
      {[[31, 13], [35.5, 13], [40, 13], [31, 16.5], [35.5, 16.5]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r=".9" fill={STREAM} stroke="none" />
      ))}
      <circle cx="40" cy="16.5" r="1.9" fill={SALMON} stroke="none" />
      <circle cx="35.5" cy="34" r="8.5" fill="var(--page)" />
      <path d="M35.5 29.5 V34 L38.6 36" />
    </Svg>
  );
}

/** Start, step: book criteria, a short checklist. */
export function IconCriteria(p: P) {
  return (
    <Svg {...p}>
      <rect x="9" y="5" width="30" height="38" rx="2" />
      {[13, 22, 31].map((y) => (
        <g key={y}>
          <path d={`M14 ${y + 1.5} l2 2 4 -4.5`} stroke={SALMON} strokeWidth="2" />
          <path d={`M24 ${y + 1} h10`} stroke={STREAM} strokeWidth="1.4" />
        </g>
      ))}
    </Svg>
  );
}

/** Start, step: invite a few people. */
export function IconInvite(p: P) {
  return (
    <Svg {...p}>
      <circle cx="17" cy="14" r="5" />
      <path d="M7 34 c0 -7 4.5 -11 10 -11 s10 4 10 11" />
      <circle cx="31" cy="17" r="4" />
      <path d="M27.5 24.5 c1 -.4 2.2 -.6 3.5 -.6 c4.5 0 8 3.4 8 9.1" />
      <circle cx="38" cy="38" r="6" fill={SALMON} stroke="none" />
      <path d="M38 35 v6 M35 38 h6" stroke="var(--page)" strokeWidth="1.8" />
    </Svg>
  );
}

/** A section divider: a few engraved current lines with one small fish heading upstream. */
/* ---------- Get a copy (book pages) ---------- */

/** A library: pediment, columns and steps, a salmon book on the steps. */
export function IconLibrary(p: P) {
  return (
    <Svg {...p}>
      <path d="M6 15 L24 6 L42 15 Z" />
      <path d="M8 15 h32 M8 35 h32 M5 39 h38" />
      <path d="M12 18 v14 M20 18 v14 M28 18 v14 M36 18 v14" />
      <rect x="21" y="9.5" width="6" height="3.4" rx=".5" fill={SALMON} stroke="none" />
      <Ripples y={44} />
    </Svg>
  );
}

/** A paper shopping bag with a book standing in it. */
export function IconBuy(p: P) {
  return (
    <Svg {...p}>
      <path d="M9 17 h30 l-2.5 22 h-25 Z" />
      <path d="M18 17 v-3 a6 6 0 0 1 12 0 v3" />
      <rect x="20" y="10" width="8" height="12" rx="1" transform="rotate(8 24 16)" fill={SALMON} stroke="none" />
      <path d="M14 23 h20 M14 28 h20" stroke={STREAM} strokeWidth="1.2" />
      <Ripples y={44} />
    </Svg>
  );
}

/** An e-reader showing lines of text: a free ebook. */
export function IconEbook(p: P) {
  return (
    <Svg {...p}>
      <rect x="12" y="5" width="24" height="33" rx="3" />
      <rect x="15.5" y="9" width="17" height="23" rx="1" />
      <path d="M18.5 14 h11 M18.5 18 h11 M18.5 22 h11 M18.5 26 h7" stroke={STREAM} strokeWidth="1.2" />
      <circle cx="24" cy="35" r="1.4" fill={SALMON} stroke="none" />
      <Ripples y={43} x1={10} x2={38} />
    </Svg>
  );
}

/** An open book set in careful type: a large salmon initial and even lines. */
export function IconTypeset(p: P) {
  return (
    <Svg {...p}>
      <path d="M24 12 C18 8 11 7.5 5 9.5 V34 C11 32 18 32.5 24 36 C30 32.5 37 32 43 34 V9.5 C37 7.5 30 8 24 12 Z" />
      <path d="M24 12 V36" />
      <rect x="9" y="14" width="5" height="5" rx=".5" fill={SALMON} stroke="none" />
      <path d="M16 15.5 h4.5 M16 18.5 h4.5 M9 22.5 h11.5 M9 26 h11.5 M28 15 h11 M28 18.5 h11 M28 22 h11 M28 25.5 h11" stroke={STREAM} strokeWidth="1.2" />
      <Ripples y={42} />
    </Svg>
  );
}

/** Headphones: a free audiobook. */
export function IconAudiobook(p: P) {
  return (
    <Svg {...p}>
      <path d="M10 28 v-5 a14 14 0 0 1 28 0 v5" />
      <rect x="7" y="26" width="7" height="11" rx="2.5" />
      <rect x="34" y="26" width="7" height="11" rx="2.5" />
      <path d="M19 29 v4 M22 26.5 v9 M25 28 v6 M28 30 v2" stroke={SALMON} strokeWidth="1.8" />
      <Ripples y={44} />
    </Svg>
  );
}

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

/** GitHub's mark, for links to the code. A brand glyph, so it's filled in the text colour rather than drawn in our line style. */
export function IconGitHub({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} fill="currentColor" aria-hidden="true">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}

/** A pencil, for Edit buttons. */
export function IconEdit({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M4 20h4L19 9l-4-4L4 16z" />
      <path d="M13.5 6.5l4 4" />
    </svg>
  );
}
