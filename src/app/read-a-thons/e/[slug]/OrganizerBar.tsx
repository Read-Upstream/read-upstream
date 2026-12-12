"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { recallKey } from "@/lib/organizer-key";

const noop = () => () => {};

/**
 * On the public invite, the organizer gets a way to edit it: signed in as the account that organizes it (`mine`),
 * or on a browser that remembers an old private key. After Save, it says so.
 */
export function OrganizerBar({ slug, saved = false, mine = false }: { slug: string; saved?: boolean; mine?: boolean }) {
  const key = useSyncExternalStore(noop, () => recallKey(`marathon:${slug}`), () => null);
  if (!mine && !key) return null;
  const base = mine ? `/read-a-thons/e/${slug}/organize?` : `/read-a-thons/e/${slug}/organize?k=${encodeURIComponent(key!)}&`;
  return (
    <div className="card mb-6 flex flex-wrap items-center justify-between gap-3 p-4">
      <p className="font-semibold">{saved ? "Saved. This is your invite as families see it." : <>You&rsquo;re organizing this read-a-thon. Families see this page.</>}</p>
      <div className="flex flex-wrap gap-2">
        <Link href={`${base}edit=1`} className="btn-secondary btn-sm">Edit it</Link>
        <Link href={base.slice(0, -1)} className="btn-quiet btn-sm">Replies and sharing</Link>
      </div>
    </div>
  );
}
