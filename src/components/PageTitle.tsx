import type { ReactNode } from "react";
import { Breadcrumbs, type Crumb } from "./Breadcrumbs";

/**
 * The top of every page: breadcrumbs (if any), the page title, a short lead under it, and the page's main action at
 * the right (a secondary button, never primary). One component so the spacing is the same on every page
 * (Jordan, 11 Dec): breadcrumbs sit space.crumbs above the title, and the first row of controls or content sits
 * space.title below the whole block (`page-title` in globals.css). Never put an eyebrow above a page title; a fact
 * worth saying goes in `lead` or `children`, under it. `npm run lint` fails on an <h1> drawn anywhere else.
 *
 *   crumbs    where the page sits (Books › Themes)
 *   icon      a club's audience icon or similar, beside the title
 *   media     a cover at the left of the whole block (a meeting, a book's analysis); `stack` puts it above on a phone
 *   lead      one paragraph under the title
 *   children  anything else that belongs to the title block (a muted line of facts, badges), under the lead
 *   action    the page's main action, at the right; stacks under the title on a phone
 */
export function PageTitle({
  title,
  crumbs,
  icon,
  media,
  stack = false,
  lead,
  action,
  children,
  className = "",
  titleClassName = "",
}: {
  title: ReactNode;
  crumbs?: Crumb[];
  icon?: ReactNode;
  media?: ReactNode;
  stack?: boolean;
  lead?: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
  className?: string;
  titleClassName?: string;
}) {
  return (
    <header className={`page-title ${className}`}>
      {crumbs && <Breadcrumbs items={crumbs} className="mb-crumbs print:hidden" />}
      <div className={media ? (stack ? "flex flex-col gap-6 sm:flex-row sm:items-start" : "flex gap-5 sm:gap-8") : undefined}>
        {media}
        {/* No wrap from sm up: a long lead used to push the action under it, not top right (Jordan, 11 Dec). */}
        <div className="flex min-w-0 flex-1 flex-wrap items-start justify-between gap-x-6 gap-y-4 sm:flex-nowrap">
          <div className="w-full min-w-0 sm:w-auto sm:flex-1">
            <div className={icon ? "flex items-center gap-3" : undefined}>
              {icon}
              <h1 className={`min-w-0 text-title ${titleClassName}`}>{title}</h1>
            </div>
            {lead && <p className="mt-3 max-w-2xl text-base">{lead}</p>}
            {children}
          </div>
          {action && <div className="flex max-w-full shrink-0 flex-col items-start gap-3 sm:items-end">{action}</div>}
        </div>
      </div>
    </header>
  );
}
