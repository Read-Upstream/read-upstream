"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { cancelMeetingAction } from "@/app/cancel-actions";

type Draft = { subject: string; body: string };

/**
 * The cancel form: whether the book carries on, then the email to members, filled in and editable. Nothing is
 * sent until the organizer presses "Cancel and email"; "Cancel without emailing" changes the calendar only.
 */
export function CancelForm({
  slug,
  k,
  number,
  bookLine,
  bookTo,
  withBook,
  withoutBook,
  after,
  undatedNote,
  canEmail,
  emailNote,
  count,
  off,
  replyTo,
}: {
  slug: string;
  k: string;
  number: number;
  bookLine: string | null;
  bookTo: "next" | "undated" | null;
  withBook: Draft;
  withoutBook: Draft;
  after: string;
  undatedNote: string;
  canEmail: boolean;
  emailNote: string | null;
  count: number;
  off: number;
  replyTo: string | null;
}) {
  const [keepBook, setKeepBook] = useState(Boolean(bookLine));
  const [subject, setSubject] = useState(bookLine ? withBook.subject : withoutBook.subject);
  const [body, setBody] = useState(bookLine ? withBook.body : withoutBook.body);
  const [edited, setEdited] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ sent: number | null } | null>(null);
  const [pending, start] = useTransition();
  const q = k ? `?k=${encodeURIComponent(k)}` : "";
  const undated = keepBook && bookTo === "undated";

  if (done) {
    return (
      <div className="card mt-6 p-5" role="status">
        <p className="font-semibold">
          Meeting cancelled.{done.sent != null ? ` The email went to ${done.sent} ${done.sent === 1 ? "member" : "members"}.` : ""}
        </p>
        <p className="mt-2 flex flex-wrap gap-2">
          <Link href={`/c/${slug}`} className="btn-primary btn-sm">Club page</Link>
          <Link href={`/c/${slug}/organize${q}`} className="btn-secondary btn-sm">Edit club</Link>
        </p>
      </div>
    );
  }

  const run = (email: Draft | null) => {
    setError(null);
    start(async () => {
      const r = await cancelMeetingAction(slug, k, number, keepBook, email);
      if (r.ok) setDone({ sent: r.sent });
      else setError(r.error);
    });
  };

  return (
    <div className="mt-6 space-y-6">
      <section className="card p-5" aria-labelledby="what-happens">
        <h2 id="what-happens" className="text-subheading">What happens</h2>
        {bookLine && (
          <label className="mt-3 flex items-start gap-2">
            <input
              type="checkbox"
              className="mt-1"
              checked={keepBook}
              onChange={(e) => {
                const on = e.target.checked;
                setKeepBook(on);
                // Swap in the matching draft unless the organizer has already written their own.
                if (!edited) {
                  setSubject(on ? withBook.subject : withoutBook.subject);
                  setBody(on ? withBook.body : withoutBook.body);
                }
              }}
            />
            <span>{bookLine}</span>
          </label>
        )}
        <p className="mt-3 text-sm text-fg-muted">{undated ? undatedNote : after}</p>
      </section>

      <section className="card space-y-4 p-5" aria-labelledby="tell-members">
        <h2 id="tell-members" className="text-subheading">Tell the members</h2>
        {canEmail ? (
          <>
            <p className="text-sm text-fg-muted">
              Change anything before you send. Each member gets their own copy{replyTo ? <>, and replies come to {replyTo}</> : null}.
            </p>
            <div>
              <label htmlFor="cancel-subject" className="label">Subject</label>
              <input
                id="cancel-subject"
                className="field"
                maxLength={150}
                value={subject}
                onChange={(e) => {
                  setSubject(e.target.value);
                  setEdited(true);
                }}
              />
            </div>
            <div>
              <label htmlFor="cancel-body" className="label">Message</label>
              <textarea
                id="cancel-body"
                className="field min-h-56"
                maxLength={5000}
                value={body}
                onChange={(e) => {
                  setBody(e.target.value);
                  setEdited(true);
                }}
              />
              <p className="help">Plain text. Leave a blank line between paragraphs.</p>
            </div>
            <p className="text-sm">
              Goes to <span className="font-semibold">{count} {count === 1 ? "member" : "members"}</span>
              {off > 0 && <> ({off} turned club emails off)</>}.
            </p>
          </>
        ) : (
          <p className="text-sm text-fg-muted">{emailNote} You can cancel now and let members know another way.</p>
        )}
      </section>

      {error && <p role="alert" className="font-semibold">{error}</p>}
      <div className="flex flex-wrap gap-2">
        {canEmail && count > 0 && (
          <button type="button" className="btn-primary" disabled={pending} onClick={() => run({ subject, body })}>
            {pending ? "Cancelling…" : `Cancel and email ${count} ${count === 1 ? "member" : "members"}`}
          </button>
        )}
        <button type="button" className={canEmail && count > 0 ? "btn-secondary" : "btn-primary"} disabled={pending} onClick={() => run(null)}>
          {pending ? "Cancelling…" : "Cancel without emailing"}
        </button>
        <Link href={`/c/${slug}/m/${number}`} className="btn-quiet">Keep the meeting</Link>
      </div>
    </div>
  );
}
