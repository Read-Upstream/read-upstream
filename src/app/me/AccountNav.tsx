"use client";

import { NavLink } from "@/components/NavLink";

/** "JC" for Jordan Clive; one letter for a one-word name. */
export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return (parts.length === 1 ? parts[0].slice(0, 2) : `${parts[0][0]}${parts.at(-1)![0]}`).toUpperCase();
}

/** The My Account sub-menu, right under the header. Scrolls sideways on narrow phones rather than wrapping. */
export function AccountNav({ tabs, name }: { tabs: { href: string; label: string }[]; name: string }) {
  return (
    <div className="border-b border-line bg-surface print:hidden">
      <div className="page flex items-center justify-between gap-4">
        <nav aria-label="My Account" className="-mx-1 min-w-0 overflow-x-auto">
          <ul className="flex gap-x-5 px-1 text-sm font-semibold whitespace-nowrap sm:gap-x-7">
            {tabs.map((t) => (
              <li key={t.href}>
                <NavLink href={t.href} className="inline-flex min-h-11 items-center">{t.label}</NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <p className="flex shrink-0 items-center gap-2 text-sm text-fg-muted" title={`Signed in as ${name}`}>
          <span className="sr-only">Signed in as </span>
          <span aria-hidden="true" className="grid size-7 place-items-center rounded-full bg-fg text-xs font-semibold text-page">
            {initials(name)}
          </span>
          <span className="hidden max-w-48 truncate sm:inline">{name}</span>
        </p>
      </div>
    </div>
  );
}
