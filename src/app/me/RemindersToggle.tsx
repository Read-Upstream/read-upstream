"use client";

import { useState, useTransition } from "react";
import { setReminders } from "@/app/member-actions";

export function RemindersToggle({ initial }: { initial: boolean }) {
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
            const r = await setReminders(v);
            if (!r.ok) setOn(!v);
          });
        }}
      />
      <span>
        <span className="font-semibold">Email me two days before each meeting</span>
        <span className="block text-sm text-fg-muted">The book, the time and place, and a link to RSVP.</span>
      </span>
    </label>
  );
}
