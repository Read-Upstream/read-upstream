"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { joinClub } from "@/app/member-actions";

export function JoinButton({ slug, code, name }: { slug: string; code: string; name: string }) {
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
            const r = await joinClub(slug, code);
            if (r.ok) {
              router.push(`/c/${slug}?joined=1`);
              router.refresh();
            } else setError(r.error);
          })
        }
      >
        {pending ? "Joining…" : `Join ${name}`}
      </button>
      {error && <p role="alert" className="mt-2 font-semibold">{error}</p>}
    </>
  );
}
