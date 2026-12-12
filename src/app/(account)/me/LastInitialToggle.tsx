"use client";

import { useState, useTransition } from "react";
import { setLastInitial } from "@/app/member-actions";
import { shownName } from "@/lib/names";

/** How your name shows to the rest of your clubs: as typed, or first name and last initial. Saves on change. */
export function LastInitialToggle({ name, initial }: { name: string; initial: boolean }) {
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
            const r = await setLastInitial(v);
            if (!r.ok) setOn(!v);
          });
        }}
      />
      <span>
        <span className="font-semibold">Show only my last initial</span>
        <span className="block text-sm text-fg-muted">
          Members of your clubs see you as <b className="text-fg">{shownName(name, on)}</b> on the member list, RSVPs and
          proposals. Visitors to a club page see only how many members it has, never names.
        </span>
      </span>
    </label>
  );
}
