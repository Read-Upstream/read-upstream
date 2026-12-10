import Link from "next/link";
import type { ReactNode } from "react";

/**
 * A 2:3 box that holds one cover at its bottom edge. Portrait covers fill it; square and wide covers
 * (picture books) sit on the same bottom line, so the titles under a row or grid of books are level.
 * Every row or grid of books puts its covers in one.
 */
export function CoverBox({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`flex aspect-[2/3] flex-col justify-end ${className}`}>{children}</div>;
}

/**
 * The design system's grid of books: the one way to show more books than fit in a row, such as a
 * catalog page or a shelf. Two across on a phone, four on a tablet, six on a computer.
 * For a single row of books use <BookCarousel>.
 */
export function BookGrid({ label, children, className = "" }: { label?: string; children: ReactNode; className?: string }) {
  return (
    <ul aria-label={label} className={`grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4 lg:grid-cols-6 ${className}`}>
      {children}
    </ul>
  );
}

/**
 * One book in a <BookGrid>: the cover in a <CoverBox>, then the title (two lines at most), then
 * up to two short lines of detail. The whole tile links to the book. `action` (a button) sits under it.
 */
export function BookTile({
  href,
  cover,
  title,
  lines = [],
  eyebrow,
  action,
}: {
  href: string;
  /** A <Cover className="w-full" />. */
  cover: ReactNode;
  title: string;
  /** Short lines under the title: an author, a year, "6 lists". */
  lines?: ReactNode[];
  /** A small label above the title, e.g. a season. */
  eyebrow?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <li className="flex flex-col text-sm">
      <Link href={href} className="group block flex-1 text-fg no-underline">
        <CoverBox className="transition-opacity group-hover:opacity-90">{cover}</CoverBox>
        {eyebrow && <p className="eyebrow mt-2">{eyebrow}</p>}
        <p className={`${eyebrow ? "mt-0.5" : "mt-2"} line-clamp-2 leading-tight font-semibold group-hover:underline`}>{title}</p>
        {lines.filter(Boolean).map((l, i) => (
          <p key={i} className="mt-0.5 line-clamp-1 text-xs text-fg-muted">{l}</p>
        ))}
      </Link>
      {action && <div className="mt-3">{action}</div>}
    </li>
  );
}
