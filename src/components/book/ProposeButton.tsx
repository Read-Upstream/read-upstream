"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { myClubsForProposing, proposeBook } from "@/app/member-actions";

type Club = { slug: string; name: string };

/**
 * "Propose this": adds the book to the reader's club's proposed books, using the same proposal flow as the club page.
 * Hidden for readers who aren't signed in or aren't in a club. One club: proposes straight away.
 * Several clubs: a small window asks which one.
 */
export function ProposeButton({ title, author }: { title: string; author: string }) {
  const [clubs, setClubs] = useState<Club[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Club | null>(null);
  const [error, setError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let live = true;
    myClubsForProposing().then((c) => live && setClubs(c)).catch(() => live && setClubs([]));
    return () => {
      live = false;
    };
  }, []);

  if (!clubs?.length) return null;

  async function propose(c: Club) {
    setBusy(true);
    setError("");
    const r = await proposeBook(c.slug, { title, author });
    setBusy(false);
    if (r.ok) {
      setDone(c);
      dialog.current?.close();
    } else setError(r.error);
  }

  if (done)
    return (
      <p className="flex items-center text-sm" role="status">
        Proposed to {done.name}.&nbsp;<Link href={`/c/${done.slug}`} className="link">See it on the club page</Link>
      </p>
    );

  return (
    <>
      <button
        type="button"
        className="btn-secondary"
        disabled={busy}
        onClick={() => (clubs.length === 1 ? propose(clubs[0]) : (setError(""), dialog.current?.showModal()))}
      >
        {busy && clubs.length === 1 ? "Proposing…" : "Propose this"}
      </button>
      {clubs.length === 1 && error && <p className="basis-full text-sm font-semibold" role="alert">{error}</p>}
      {clubs.length > 1 && (
        <dialog
          ref={dialog}
          aria-labelledby="propose-h"
          className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-lg border border-line bg-page p-6 text-fg backdrop:bg-fg/40"
          onClick={(e) => e.target === dialog.current && dialog.current?.close()}
        >
          <h2 id="propose-h" className="text-heading">Propose {title} to which club?</h2>
          <ul className="mt-4 space-y-2">
            {clubs.map((c) => (
              <li key={c.slug}>
                <button type="button" className="btn-secondary w-full justify-start" disabled={busy} onClick={() => propose(c)}>
                  {c.name}
                </button>
              </li>
            ))}
          </ul>
          {error && <p className="mt-3 text-sm font-semibold" role="alert">{error}</p>}
          <button type="button" className="link mt-4 text-sm" onClick={() => dialog.current?.close()}>Cancel</button>
        </dialog>
      )}
    </>
  );
}
