"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { joinAndRsvp, joinClub } from "@/app/member-actions";

/** Join with an invite link, or, for a club taking new members, Join and RSVP to its next session. */
export function JoinButton({ slug, code, label, open = false }: { slug: string; code: string; label: string; open?: boolean }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const router = useRouter();
  return (
    <>
      <button
        type="button"
        disabled={pending}
        className="btn-primary mt-4 w-full sm:w-auto"
        onClick={() =>
          start(async () => {
            const r = open ? await joinAndRsvp(slug) : await joinClub(slug, code);
            if (r.ok) {
              router.push(`/c/${slug}?joined=1`);
              router.refresh();
            } else setError(r.error);
          })
        }
      >
        {pending ? "Joining…" : label}
      </button>
      {error && <p role="alert" className="mt-2 font-semibold">{error}</p>}
    </>
  );
}
