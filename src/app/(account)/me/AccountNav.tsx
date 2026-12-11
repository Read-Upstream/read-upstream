"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { accountTabs } from "@/components/sections";
import { SubNav } from "@/components/SubNav";
import { rememberWho } from "@/components/Who";

/**
 * Marks a page as part of My Account (its own pages, a club you're in, a read-a-thon invite when signed in), and
 * keeps the name and organizer flag the header's avatar and My Account dropdown read (Who) up to date.
 */
export function AccountNav({ organizer, name }: { organizer: boolean; name: string }) {
  const router = useRouter();
  useEffect(() => rememberWho({ name, organizer }), [name, organizer]);
  // Every My Account tab, in full, so moving between them doesn't wait on the server (Jordan, 11 Dec).
  useEffect(() => accountTabs(organizer).forEach((t) => router.prefetch(t.href)), [organizer, router]);
  return <SubNav section="account" />;
}
