import Link from "next/link";
import type { ReactNode } from "react";

/**
 * The design system's event row: the one row format for a club meeting, a read-a-thon or a club, anywhere
 * the site lists them (My Events, Coming up on /read-a-thons). Cover on the left, then an eyebrow with the
 * date, the title, a line of detail and the person's status. The whole row opens the public page; someone who
 * runs it also gets one Manage button on the right, so admins and participants see the same shape.
 * A private event has no page: leave out `href` and the row is not a link.
 */
export function EventRow({
  href,
  art,
  eyebrow,
  title,
  sub,
  status,
  statusStrong = false,
  manage,
  more,
}: {
  href?: string;
  art: ReactNode;
  eyebrow?: ReactNode;
  title: string;
  sub?: ReactNode;
  status?: ReactNode;
  /** A call to action (e.g. "RSVP now") rather than a settled answer. */
  statusStrong?: boolean;
  manage?: { href: string; label?: string };
  /** More under the status, e.g. the RSVP summary an organizer sees on My Events. */
  more?: ReactNode;
}) {
  // Phones (Jordan, 12 Dec): cover and title on top, then the RSVP summary across the card's full width, then a
  // full-width Manage button. From @lg up, the summary sits under the title and Manage on the right, as before.
  const span = more ? "@lg:row-span-2" : "";
  return (
    <div className="@container">
      <div
        className={`card relative grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-4 gap-y-3 p-4 @lg:items-center ${href ? "transition-colors hover:border-fg" : ""}`}
      >
        <span className={`col-start-1 row-start-1 self-start ${span}`}>{art}</span>
        <div className={`row-start-1 min-w-0 ${manage ? "col-span-2 @lg:col-span-1" : "col-start-2"} @lg:col-start-2`}>
          {eyebrow && <span className="eyebrow block">{eyebrow}</span>}
          {href ? (
            <Link href={href} className="serif block text-subheading leading-tight text-fg no-underline after:absolute after:inset-0 after:content-['']">
              {title}
            </Link>
          ) : (
            <span className="serif block text-subheading leading-tight text-fg">{title}</span>
          )}
          {sub && <span className="block text-sm text-fg-muted">{sub}</span>}
          {status && <span className={`mt-1 block text-sm text-fg ${statusStrong ? "font-semibold" : ""}`}>{status}</span>}
        </div>
        {more && <div className="col-span-3 min-w-0 @lg:col-span-1 @lg:col-start-2 @lg:row-start-2 @lg:max-w-md">{more}</div>}
        {manage ? (
          <Link
            href={manage.href}
            className={`btn-secondary btn-sm relative z-10 col-span-3 w-full @lg:col-span-1 @lg:col-start-3 @lg:row-start-1 @lg:w-auto ${span}`}
          >
            {manage.label ?? "Manage"}
          </Link>
        ) : href ? (
          <span aria-hidden="true" className={`col-start-3 row-start-1 self-center text-heading text-fg ${span}`}>›</span>
        ) : null}
      </div>
    </div>
  );
}
