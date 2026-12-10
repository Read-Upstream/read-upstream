"use client";

import type { ReactNode } from "react";

/**
 * Saved, then edit (design system rule): once something is saved it reads as information, not as a form.
 * Open fields appear only after someone presses Edit, and go away again when they save or cancel.
 *
 *   <SavedFacts onEdit={() => setEditing(true)}>
 *     <Fact label="Club name">Dad Book Club</Fact>
 *   </SavedFacts>
 */
export function SavedFacts({
  children,
  onEdit,
  editLabel = "Edit",
  note,
  preview = false,
  className = "card p-5",
}: {
  children: ReactNode;
  /** Leave out for people who can see but not change it. */
  onEdit?: () => void;
  /** Show the Edit button without an action (the design system's specimen). */
  preview?: boolean;
  editLabel?: string;
  /** A line above the facts, e.g. "Only for this meeting." */
  note?: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      {(note || onEdit || preview) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          {note ? <div className="min-w-0 flex-1 text-sm text-fg-muted">{note}</div> : <span />}
          {(onEdit || preview) && (
            <button type="button" onClick={onEdit} className="btn-secondary btn-sm shrink-0">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-4" aria-hidden="true">
                <path d="M4 20h4L19 9l-4-4L4 16z" />
                <path d="M13.5 6.5l4 4" />
              </svg>
              {editLabel}
            </button>
          )}
        </div>
      )}
      <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">{children}</dl>
    </div>
  );
}

/** One saved value: a small label over the value. `wide` spans both columns (lists, long text). */
export function Fact({ label, children, wide = false }: { label: string; children: ReactNode; wide?: boolean }) {
  const empty = children === null || children === undefined || children === "" || children === false;
  return (
    <div className={wide ? "sm:col-span-2" : ""}>
      <dt className="eyebrow">{label}</dt>
      <dd className="mt-1 text-fg">{empty ? <span className="text-fg-muted">Not set</span> : children}</dd>
    </div>
  );
}

/** Save and Cancel under a form opened from SavedFacts. */
export function EditActions({ pending, onCancel, saveLabel = "Save" }: { pending: boolean; onCancel?: () => void; saveLabel?: string }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="submit" disabled={pending} className="btn-primary">{pending ? "Saving…" : saveLabel}</button>
      {onCancel && (
        <button type="button" onClick={onCancel} disabled={pending} className="btn-secondary">Cancel</button>
      )}
    </div>
  );
}
