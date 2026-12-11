"use client";

import { SubNav } from "@/components/SubNav";

/** "JC" for Jordan Clive; one letter for a one-word name. */
export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return (parts.length === 1 ? parts[0].slice(0, 2) : `${parts[0][0]}${parts.at(-1)![0]}`).toUpperCase();
}

/** The My Account sub-menu, right under the header: who is signed in at the left, the tabs at the right. */
export function AccountNav({ tabs, name }: { tabs: { href: string; label: string }[]; name: string }) {
  return (
    <SubNav label="My Account" tabs={tabs}>
      <p className="flex items-center gap-2 text-sm text-fg-muted" title={`Signed in as ${name}`}>
        <span className="sr-only">Signed in as </span>
        <span aria-hidden="true" className="grid size-7 place-items-center rounded-full bg-fg text-xs font-semibold text-page">
          {initials(name)}
        </span>
        <span className="hidden max-w-48 truncate sm:inline">{name}</span>
      </p>
    </SubNav>
  );
}
