"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Banner } from "@/lib/banner";
import { YourTime } from "./YourTime";

/**
 * A banner under the header for the days before a featured club's session
 * (the Read Upstream Parents' Social Science Book Club), linking to that session's page.
 */
export function SessionBanner() {
  const [b, setB] = useState<Banner | null>(null);
  useEffect(() => {
    let live = true;
    fetch("/api/banner")
      .then((r) => (r.ok ? r.json() : null))
      .then((x: Banner | null) => {
        if (live && x && !localStorage.getItem(`ru-banner-hidden:${x.href}`)) setB(x);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  if (!b) return null;
  return (
    <div className="border-b border-line bg-accent/15 print:hidden" role="region" aria-label="Coming up">
      <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-2.5 text-sm">
        <p className="min-w-0 flex-1">
          <span className="font-semibold">
            {b.when}
            {b.time ? `, ${b.time}` : ""}
          </span>
          {b.tz && b.rawTime ? <YourTime date={b.date} time={b.rawTime} tz={b.tz} /> : null}
          {": "}
          {b.club} meets{b.online ? " online" : ""}
          {b.book ? (
            <>
              {" "}to talk about <em>{b.book}</em>
            </>
          ) : null}
          .{" "}
          <Link href={b.href} className="font-semibold whitespace-nowrap underline underline-offset-2">
            See the session
          </Link>
        </p>
        <button
          type="button"
          aria-label="Hide this announcement"
          onClick={() => {
            localStorage.setItem(`ru-banner-hidden:${b.href}`, "1");
            setB(null);
          }}
          className="shrink-0 rounded px-2 py-1 text-lg leading-none text-fg-muted hover:text-fg"
        >
          ×
        </button>
      </div>
    </div>
  );
}
