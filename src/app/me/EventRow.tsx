import Link from "next/link";
import type { ReactNode } from "react";

/**
 * One row format for everything on My Events: club meetings, read-a-thons and clubs, whether you
 * run them or just go. The row opens the public page; someone who runs it also gets one Manage
 * button on the right, so admins and participants see the same shape and no extra row of links.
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
}: {
  href: string;
  art: ReactNode;
  eyebrow?: ReactNode;
  title: string;
  sub?: ReactNode;
  status?: ReactNode;
  /** A call to action (e.g. "RSVP now") rather than a settled answer. */
  statusStrong?: boolean;
  manage?: { href: string; label?: string };
}) {
  return (
    <div className="card relative flex items-center gap-4 p-4 hover:border-fg">
      <span className="shrink-0 self-start">{art}</span>
      <span className="min-w-0 flex-1">
        {eyebrow && <span className="eyebrow block">{eyebrow}</span>}
        <Link href={href} className="serif block text-subheading leading-tight text-fg no-underline after:absolute after:inset-0 after:content-['']">
          {title}
        </Link>
        {sub && <span className="block text-sm text-fg-muted">{sub}</span>}
        {status && <span className={`mt-1 block text-sm text-fg ${statusStrong ? "font-semibold" : ""}`}>{status}</span>}
      </span>
      {manage ? (
        <Link href={manage.href} className="btn-secondary btn-sm relative z-10 shrink-0">
          {manage.label ?? "Manage"}
        </Link>
      ) : (
        <span aria-hidden="true" className="text-heading text-fg">›</span>
      )}
    </div>
  );
}
