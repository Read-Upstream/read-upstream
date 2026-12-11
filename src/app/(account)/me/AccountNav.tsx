"use client";

import { useEffect } from "react";
import { SubNav } from "@/components/SubNav";
import { accountTabs } from "@/components/sections";
import { rememberWho, WhoChip } from "@/components/Who";

/**
 * The My Account sub-menu, right under the header: who is signed in at the left, the tabs at the right (Organizer
 * only for organizers). Also on the pages of a club you're in and on read-a-thon invites when signed in (their
 * layouts). Its tabs are prefetched in full, so moving between them doesn't wait on the server (Jordan, 11 Dec).
 */
export function AccountNav({ organizer, name }: { organizer: boolean; name: string }) {
  // Keep the name and organizer flag the other sub-menus and the header read (Who) up to date.
  useEffect(() => rememberWho({ name, organizer }), [name, organizer]);
  return (
    <SubNav section="account" label="My Account" tabs={accountTabs(organizer)} prefetch>
      <WhoChip name={name} />
    </SubNav>
  );
}
