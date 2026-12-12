import { Saira_Condensed } from "next/font/google";

// Only this logo uses it, so the font loads only on pages that show the logo.
const saira = Saira_Condensed({ subsets: ["latin"], weight: "700", display: "swap" });

/**
 * Patrol Family's logo, built exactly as patrolfamily.com's header builds it (measured there, 11 Dec): the
 * three chevrons in a 48-unit box at 1.2× the text size, a 0.4em gap, then PATROL FAMILY in Saira Condensed
 * Bold, all caps, letter-spacing 0.05em. At the site's 20px that is a 24px mark, an 8px gap and a 122px
 * wordmark. The earlier drawn-outline version had a wider face and a smaller mark (Jordan, 11 Dec).
 * Drawn in the text colour so it suits both themes. Only on My Events → Connected apps.
 */
export function PatrolFamilyLogo({ size = 20, className = "" }: { /** The wordmark's font size in px. */ size?: number; className?: string }) {
  return (
    <span className={`inline-flex items-center ${className}`} style={{ fontSize: size, gap: "0.4em" }} role="img" aria-label="Patrol Family">
      <svg viewBox="0 0 48 48" width="1.2em" height="1.2em" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
        <path d="M11 20 L24 9 L37 20" />
        <path d="M11 29 L24 18 L37 29" />
        <path d="M11 38 L24 27 L37 38" />
      </svg>
      <span aria-hidden="true" className={`${saira.className} font-bold uppercase leading-none tracking-[0.05em]`}>{/* token-exempt: Patrol Family's own wordmark is set in capitals */}
        Patrol Family
      </span>
    </span>
  );
}
