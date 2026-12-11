"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { recallKey } from "@/lib/organizer-key";

const noop = () => () => {};

/** On the public invite, the organizer (whose browser remembers the key) gets a way to edit it. After Save, it says so. */
export function OrganizerBar({ slug, saved = false }: { slug: string; saved?: boolean }) {
  const key = useSyncExternalStore(noop, () => recallKey(`marathon:${slug}`), () => null);
  if (!key) return null;
  const base = `/read-a-thons/e/${slug}/organize?k=${encodeURIComponent(key)}`;
  return (
    <div className="card mb-6 flex flex-wrap items-center justify-between gap-3 p-4">
      <p className="font-semibold">{saved ? "Saved. This is your invite as families see it." : <>You&rsquo;re organizing this read-a-thon. Families see this page.</>}</p>
      <div className="flex flex-wrap gap-2">
        <Link href={`${base}&edit=1`} className="btn-secondary btn-sm">Edit it</Link>
        <Link href={base} className="btn-quiet btn-sm">Replies and sharing</Link>
      </div>
    </div>
  );
}
