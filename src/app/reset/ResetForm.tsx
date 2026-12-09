"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { resetPassword } from "@/app/member-actions";

export function ResetForm({ token }: { token: string }) {
  const [pw, setPw] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setError("");
        start(async () => {
          const r = await resetPassword(token, pw);
          if (!r.ok) return setError(r.error);
          router.push("/me");
          router.refresh();
        });
      }}
    >
      <div>
        <label htmlFor="pw" className="label">New password</label>
        <input id="pw" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} maxLength={200} className="field" />
        <p className="help mt-1">At least 8 characters. This signs you out on other devices.</p>
      </div>
      {error && (
        <p role="alert" className="font-semibold">
          {error} {error.includes("expired") && <Link href="/forgot" className="link">New link</Link>}
        </p>
      )}
      <button disabled={pending} className="btn-primary w-full">{pending ? "Saving…" : "Save and sign in"}</button>
    </form>
  );
}
