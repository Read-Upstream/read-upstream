"use client";

import { useState, useTransition } from "react";
import { requestReset } from "@/app/member-actions";

export function ForgotForm() {
  const [email, setEmail] = useState("");
  const [done, setDone] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  if (done) return <p role="status">{done}</p>;
  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setError("");
        start(async () => {
          const r = await requestReset(email);
          if (r.ok) setDone(r.message);
          else setError(r.error);
        });
      }}
    >
      <div>
        <label htmlFor="email" className="label">Email</label>
        <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={254} className="field" />
      </div>
      {error && <p role="alert" className="font-semibold">{error}</p>}
      <button disabled={pending} className="btn-primary w-full">{pending ? "Sending…" : "Send reset link"}</button>
    </form>
  );
}
