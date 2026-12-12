import type { Audience } from "@/lib/types";

/**
 * Line icons for the club tools: engraved-style ink strokes with one salmon accent,
 * to match the woodcut current and the book-and-fish mark. Decorative only.
 */

const INK = "var(--fg)";
const SALMON = "var(--accent)";

function Svg({ size = 40, children, className = "" }: { size?: number; children: React.ReactNode; className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
      className={className}
      aria-hidden="true"
      fill="none"
      stroke={INK}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

/** A grown-up: head and shoulders. hair: "short" | "long". */
function Grown({ x, hair = "short" }: { x: number; hair?: "short" | "long" | "none" }) {
  return (
    <g>
      <circle cx={x} cy={12} r={5} />
      {hair === "short" && <path d={`M${x - 5} 11 C${x - 4} 6 ${x + 4} 6 ${x + 5} 11`} strokeWidth={3} />}
      {hair === "long" && <path d={`M${x - 5.5} 17 C${x - 7} 9 ${x - 3} 5.5 ${x} 5.5 C${x + 3} 5.5 ${x + 7} 9 ${x + 5.5} 17`} />}
      <path d={`M${x - 8} 32 C${x - 8} 24 ${x - 5} 20 ${x} 20 C${x + 5} 20 ${x + 8} 24 ${x + 8} 32`} />
    </g>
  );
}

function Kid({ x }: { x: number }) {
  return (
    <g>
      <circle cx={x} cy={21} r={3.6} />
      <path d={`M${x - 5.5} 34 C${x - 5.5} 29 ${x - 3.5} 26.5 ${x} 26.5 C${x + 3.5} 26.5 ${x + 5.5} 29 ${x + 5.5} 34`} />
    </g>
  );
}

/** The open book everyone in the club shares. */
function Book() {
  return (
    <g>
      <path d="M24 36 C19 33.5 13 33 8 34.5 V43 C13 41.5 19 42 24 44.5 C29 42 35 41.5 40 43 V34.5 C35 33 29 33.5 24 36 Z" fill="var(--surface)" />
      <path d="M24 36 V44" />
      <path d="M12 38 C15 37.2 18 37.6 20.5 38.6" stroke={SALMON} />
      <path d="M27.5 38.6 C30 37.6 33 37.2 36 38" stroke={SALMON} />
    </g>
  );
}

export function AudienceIcon({ audience, size = 44 }: { audience: Audience; size?: number }) {
  return (
    <Svg size={size}>
      {/* Grown-ups' clubs show only grown-ups (Jordan, 10 Dec): a group, a couple, two dads, two moms. */}
      {audience === "adults" && (
        <>
          <Grown x={12} hair="short" />
          <Grown x={24} hair="long" />
          <Grown x={36} hair="short" />
        </>
      )}
      {audience === "parents" && (
        <>
          <Grown x={16} hair="short" />
          <Grown x={32} hair="long" />
        </>
      )}
      {audience === "dads" && (
        <>
          <Grown x={16} hair="short" />
          <Grown x={32} hair="short" />
        </>
      )}
      {audience === "moms" && (
        <>
          <Grown x={16} hair="long" />
          <Grown x={32} hair="long" />
        </>
      )}
      {audience === "kids" && (
        <>
          <Kid x={15} />
          <Kid x={24} />
          <Kid x={33} />
        </>
      )}
      {audience === "family" && (
        <>
          <Grown x={13} hair="short" />
          <Kid x={24} />
          <Grown x={35} hair="long" />
        </>
      )}
      <Book />
    </Svg>
  );
}

export function CalendarIcon({ size = 24 }: { size?: number }) {
  return (
    <Svg size={size}>
      <rect x={7} y={10} width={34} height={31} rx={3} />
      <path d="M7 19 H41 M16 6 V13 M32 6 V13" />
      <path d="M17 30 L22 34 L31 25" stroke={SALMON} strokeWidth={3} />
    </Svg>
  );
}

export function ShareIcon({ size = 24, onSalmon = false }: { size?: number; onSalmon?: boolean }) {
  return (
    <Svg size={size}>
      <path d="M17 18 H11 V41 H37 V18 H31" />
      <path d="M24 29 V6 M16 13 L24 5.5 L32 13" stroke={onSalmon ? INK : SALMON} strokeWidth={3} />
    </Svg>
  );
}

export function RecordIcon({ size = 24 }: { size?: number }) {
  return (
    <Svg size={size}>
      <rect x={10} y={8} width={28} height={34} rx={3} />
      <path d="M18 8 V5 H30 V8" />
      <path d="M24 16 L26.4 21 L31.8 21.6 L27.8 25.3 L28.9 30.6 L24 28 L19.1 30.6 L20.2 25.3 L16.2 21.6 L21.6 21 Z" fill={SALMON} stroke={SALMON} strokeWidth={1.2} />
      <path d="M16 36 H32" />
    </Svg>
  );
}

export function ShelfIcon({ size = 24 }: { size?: number }) {
  return (
    <Svg size={size}>
      <path d="M5 40 H43" />
      <rect x={9} y={14} width={6} height={26} />
      <rect x={16} y={10} width={7} height={30} fill={SALMON} stroke={SALMON} />
      <rect x={24} y={16} width={6} height={24} />
      <path d="M32 18.5 L37.5 17 L43 38.5 L37.5 40 Z" />
    </Svg>
  );
}

/** A club's members: two people side by side, the nearer one's head in salmon. */
export function MembersIcon({ size = 24 }: { size?: number }) {
  return (
    <Svg size={size}>
      <circle cx={31} cy={15} r={5.5} />
      <path d="M22 33 A10 10 0 0 1 41 33 V38" />
      <circle cx={18} cy={19} r={6} fill={SALMON} stroke={SALMON} />
      <path d="M7 41 V38 A11 11 0 0 1 29 38 V41" />
    </Svg>
  );
}

export function PinIcon({ size = 24 }: { size?: number }) {
  return (
    <Svg size={size}>
      <path d="M24 43 C24 43 11 29 11 19 A13 13 0 0 1 37 19 C37 29 24 43 24 43 Z" />
      <circle cx={24} cy={19} r={4.5} fill={SALMON} stroke={SALMON} />
    </Svg>
  );
}

/** Virtual clubs: a video camera. */
export function VideoIcon({ size = 24 }: { size?: number }) {
  return (
    <Svg size={size}>
      <rect x={6} y={14} width={26} height={20} rx={4} />
      <path d="M32 21 L42 15 V33 L32 27 Z" />
      <circle cx={13} cy={21} r={2.5} fill={SALMON} stroke={SALMON} />
    </Svg>
  );
}

export function KeyIcon({ size = 24 }: { size?: number }) {
  return (
    <Svg size={size}>
      <circle cx={16} cy={24} r={8} />
      <circle cx={16} cy={24} r={2.5} fill={SALMON} stroke={SALMON} />
      <path d="M24 24 H42 M36 24 V31 M41 24 V29" />
    </Svg>
  );
}

export function ListIcon({ size = 24 }: { size?: number }) {
  return (
    <Svg size={size}>
      <path d="M18 13 H40 M18 24 H40 M18 35 H34" />
      <circle cx={10} cy={13} r={2.5} fill={SALMON} stroke={SALMON} />
      <circle cx={10} cy={24} r={2.5} />
      <circle cx={10} cy={35} r={2.5} />
    </Svg>
  );
}

/** A printed chart with chunks ticked off, for the read-a-thon wall chart. */
export function WallChartIcon({ size = 24 }: { size?: number }) {
  return (
    <Svg size={size}>
      <rect x={9} y={6} width={30} height={36} rx={2} />
      <path d="M21 15 H33 M21 23 H33 M21 31 H29" />
      <path d="M13 15 L15.5 17.5 L19 12.5 M13 23 L15.5 25.5 L19 20.5" stroke={SALMON} strokeWidth={2.5} />
    </Svg>
  );
}

/** A clock, for pacing. */
export function ClockIcon({ size = 24 }: { size?: number }) {
  return (
    <Svg size={size}>
      <circle cx={24} cy={25} r={16} />
      <path d="M20 5 H28" />
      <path d="M24 25 V15 M24 25 L31 29" stroke={SALMON} strokeWidth={3} />
    </Svg>
  );
}

/** A small salmon heading upstream, for list bullets and step markers. */
export function FishBullet({ size = 18, className = "" }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 12" width={size} height={size / 2} aria-hidden="true" className={className}>
      <path d="M1 6 C2.5 3 6 1.8 10 1.8 C13.5 1.8 16.5 3 18.5 4.6 L23 1.5 L21.8 6 L23 10.5 L18.5 7.4 C16.5 9 13.5 10.2 10 10.2 C6 10.2 2.5 9 1 6 Z" fill={SALMON} />
      <circle cx={4.6} cy={5.4} r={0.9} fill="var(--page)" />
    </svg>
  );
}
