"use client";

import { useState, useTransition } from "react";
import { unsubscribeClubEmails } from "@/app/club-email-actions";

export function UnsubscribeButton({ p, t }: { p: string; t: string }) {
  const [state, setState] = useState<"idle" | "done" | "bad">("idle");
  const [pending, start] = useTransition();
  if (state === "done") return <p className="mt-6 font-semibold">Done. You won&rsquo;t get club emails anymore.</p>;
  return (
    <div className="mt-6">
      <button
        type="button"
        className="btn-primary"
        disabled={pending}
        onClick={() => start(async () => setState((await unsubscribeClubEmails(p, t)).ok ? "done" : "bad"))}
      >
        {pending ? "One moment…" : "Stop club emails"}
      </button>
      {state === "bad" && <p className="mt-3 text-sm">That link didn&rsquo;t work. Sign in and turn off club emails in My Account › Settings.</p>}
    </div>
  );
}
