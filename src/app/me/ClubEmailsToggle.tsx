"use client";

import { useState, useTransition } from "react";
import { setClubEmails } from "@/app/club-email-actions";

export function ClubEmailsToggle({ initial }: { initial: boolean }) {
  const [on, setOn] = useState(initial);
  const [pending, start] = useTransition();
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input
        type="checkbox"
        className="check mt-0.5"
        checked={on}
        disabled={pending}
        onChange={(e) => {
          const v = e.target.checked;
          setOn(v);
          start(async () => {
            const r = await setClubEmails(v);
            if (!r.ok) setOn(!v);
          });
        }}
      />
      <span>
        <span className="font-semibold">Get emails from my clubs’ organizers</span>
        <span className="block text-sm text-fg-muted">Messages an organizer or host sends to the whole club. Replies go only to them.</span>
      </span>
    </label>
  );
}
