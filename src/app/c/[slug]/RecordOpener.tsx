"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { checkKey } from "@/app/actions";

/** "Fill in tonight's record": asks for the chapter's record code, then opens the record form. */
export function RecordOpener({ slug, number, label }: { slug: string; number: number; label: string }) {
  const [open, setOpen] = useState(false);
  const [key, setKey] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="btn-primary mt-4 w-full">
        {label}
      </button>
    );
  }
  return (
    <form
      className="card mt-4 space-y-3 p-5"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        const k = key.trim();
        if (await checkKey(slug, number, k)) {
          router.push(`/c/${slug}/m/${number}/record?k=${encodeURIComponent(k)}`);
        } else {
          setError("That code didn't work. Ask your host for the chapter's record code.");
          setBusy(false);
        }
      }}
    >
      <label htmlFor="rk" className="label">Record code</label>
      <input id="rk" value={key} onChange={(e) => setKey(e.target.value)} autoCapitalize="none" autoCorrect="off" autoComplete="off" className="field" />
      {error && <p role="alert" className="font-semibold">{error}</p>}
      <button disabled={busy || !key.trim()} className="btn-primary w-full">{busy ? "Checking…" : "Open the record"}</button>
      <p className="text-sm text-muted">Your host has the code. Or scan the QR code on their phone.</p>
    </form>
  );
}
