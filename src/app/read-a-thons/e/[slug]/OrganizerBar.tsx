"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { recallKey } from "@/lib/organizer-key";

const noop = () => () => {};

/** On the public invite, the organizer (whose browser remembers the key) gets a way to edit it. */
export function OrganizerBar({ slug }: { slug: string }) {
  const key = useSyncExternalStore(noop, () => recallKey(`marathon:${slug}`), () => null);
  if (!key) return null;
  const base = `/read-a-thons/e/${slug}/organize?k=${encodeURIComponent(key)}`;
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-surface px-4 py-3">
      <p className="font-semibold">You&rsquo;re organizing this read-a-thon. Families see this page.</p>
      <div className="flex flex-wrap gap-2">
        <Link href={`${base}&edit=1`} className="btn-secondary btn-sm">Edit it</Link>
        <Link href={base} className="btn-quiet btn-sm">Replies and sharing</Link>
      </div>
    </div>
  );
}
