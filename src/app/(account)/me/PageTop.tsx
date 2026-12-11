import type { ReactNode } from "react";

/**
 * The top of every My Account page (Jordan, 11 Dec): the page title at the left, as on Books and Lists, and the
 * page's main action at the right (a secondary button, never primary), with anything under it, such as Edit club
 * under the club toggle, stacked at the right too.
 */
export function PageTop({ title, lead, action }: { title: ReactNode; lead?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <h1 className="text-title">{title}</h1>
        {lead && <p className="mt-3 max-w-2xl text-lg">{lead}</p>}
      </div>
      {action && <div className="flex max-w-full flex-col items-start gap-3 sm:items-end">{action}</div>}
    </div>
  );
}
