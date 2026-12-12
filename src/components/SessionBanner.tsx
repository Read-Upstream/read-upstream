"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Banner } from "@/lib/banner";
import { YourTime } from "./YourTime";

/**
 * The salmon announcement bar under the header menu, on every page (Jordan, 12 Dec): the featured club's
 * (21st Century Parenting Book Club) next session, where if it's public, the book, and a sign-up link that lands
 * on Join and RSVP. Fetched after the page so every page stays cached; hiding it hides only this session's bar.
 */
export function SessionBanner() {
  const [b, setB] = useState<Banner | null>(null);
  useEffect(() => {
    let live = true;
    fetch("/api/banner")
      .then((r) => (r.ok ? r.json() : null))
      .then((x: Banner | null) => {
        if (live && x && !localStorage.getItem(`ru-banner-hidden:${x.id}`)) setB(x);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  if (!b) return null;
  return (
    <div className="bg-accent text-on-accent print:hidden" role="region" aria-label="Coming up">
      <div className="page flex items-start gap-3 py-2.5 text-sm sm:items-center">
        <p className="min-w-0 flex-1">
          <span className="font-semibold">{b.club}</span>
          {" · "}
          <span className="font-semibold">
            {b.when}
            {b.time ? `, ${b.time}` : ""}
          </span>
          {b.tz && b.rawTime ? <YourTime date={b.date} time={b.rawTime} tz={b.tz} /> : null}
          {b.where ? ` · ${b.where}` : ""}
          {" · "}
          {b.book ? <em>{b.book}</em> : "Book to be chosen"}
          {" "}
          <Link href={b.href} className="ml-1 font-semibold whitespace-nowrap text-on-accent underline underline-offset-2">
            {b.signup ? "Sign up" : "See the session"}
          </Link>
        </p>
        <button
          type="button"
          aria-label="Hide this announcement"
          onClick={() => {
            localStorage.setItem(`ru-banner-hidden:${b.id}`, "1");
            setB(null);
          }}
          className="shrink-0 rounded px-2 py-1 text-subheading leading-none text-on-accent/70 hover:text-on-accent"
        >
          ×
        </button>
      </div>
    </div>
  );
}
