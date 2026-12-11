"use client";

import { SubNav } from "@/components/SubNav";
import { accountTabs } from "@/components/sections";

/** "JC" for Jordan Clive; one letter for a one-word name. */
export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return (parts.length === 1 ? parts[0].slice(0, 2) : `${parts[0][0]}${parts.at(-1)![0]}`).toUpperCase();
}

/**
 * The My Account sub-menu, right under the header: who is signed in at the left, the tabs at the right (Dashboard
 * only for organizers). Also on the pages of a club you're in and on read-a-thon invites when signed in (their layouts).
 */
export function AccountNav({ organizer, name }: { organizer: boolean; name: string }) {
  return (
    <SubNav section="account" label="My Account" tabs={accountTabs(organizer)}>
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
