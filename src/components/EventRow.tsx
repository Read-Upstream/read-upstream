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
  return (
    <div className={`card relative flex items-center gap-4 p-4 ${href ? "transition-colors hover:border-fg" : ""}`}>
      <span className="shrink-0 self-start">{art}</span>
      <div className="min-w-0 flex-1">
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
        {more && <div className="mt-3 max-w-md">{more}</div>}
      </div>
      {manage ? (
        <Link href={manage.href} className="btn-secondary btn-sm relative z-10 shrink-0">
          {manage.label ?? "Manage"}
        </Link>
      ) : href ? (
        <span aria-hidden="true" className="text-heading text-fg">›</span>
      ) : null}
    </div>
  );
}
