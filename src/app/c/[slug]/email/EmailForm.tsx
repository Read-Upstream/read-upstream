"use client";

import { useState, useTransition } from "react";
import { emailClub } from "@/app/club-email-actions";

type Props = { slug: string; count: number; off: number; left: number; cap: number };

export function EmailForm({ slug, count, off, left, cap }: Props) {
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<number | null>(null);
  const [pending, start] = useTransition();

  if (sent !== null) {
    return (
      <div className="card mt-6 p-5">
        <p className="font-semibold">Sent to {sent} {sent === 1 ? "member" : "members"}.</p>
        <p className="mt-1 text-sm text-fg-muted">Replies will come to your own inbox.</p>
      </div>
    );
  }
  if (count === 0) return <p className="card mt-6 p-5">Nobody to email yet. Once members join with an account, you can email them here.</p>;
  if (left === 0) return <p className="card mt-6 p-5">Your club has sent {cap} emails in the last day. You can send again tomorrow.</p>;

  return (
    <form
      className="card mt-6 space-y-4 p-5"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        start(async () => {
          const r = await emailClub(slug, subject, body);
          if (r.ok) setSent(r.sent);
          else setError(r.error);
        });
      }}
    >
      <div>
        <label htmlFor="subject" className="label">Subject</label>
        <input id="subject" className="field" maxLength={150} value={subject} onChange={(e) => setSubject(e.target.value)} required />
      </div>
      <div>
        <label htmlFor="body" className="label">Message</label>
        <textarea id="body" className="field min-h-48" maxLength={5000} value={body} onChange={(e) => setBody(e.target.value)} required />
        <p className="help">Plain text. Leave a blank line between paragraphs. A link back to the club page goes at the bottom.</p>
      </div>
      <p className="text-sm">
        Goes to <span className="font-semibold">{count} {count === 1 ? "member" : "members"}</span>
        {off > 0 && <> ({off} turned club emails off)</>}. Your club can send {left === cap ? `${cap} emails a day` : "1 more today"}.
      </p>
      {error && <p className="text-sm font-semibold" role="alert">{error}</p>}
      <button type="submit" className="btn-primary" disabled={pending}>
        {pending ? "Sending…" : `Send to ${count} ${count === 1 ? "member" : "members"}`}
      </button>
    </form>
  );
}
