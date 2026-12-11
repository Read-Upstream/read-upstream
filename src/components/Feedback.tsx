"use client";

import { useActionState, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { suggestChange, type SuggestState } from "@/app/suggest-actions";
import { FEEDBACK_SECTIONS, SUGGEST_SECTIONS } from "@/lib/suggest-sections";

/**
 * Feedback, on every page (Jordan, 11 Dec): a tab on the left edge on wide screens and a small round button at the
 * bottom left on phones (a tab on a phone's edge covers text and gets in the way of swiping back). Either one opens
 * the form in a modal over the page. On a book page the form is "Suggest a change" for that book, with its parts
 * to choose from; anywhere else it is feedback about the site, sent with the page it came from.
 * Book pages say which book they are with <FeedbackBook>; <SuggestChangeButton> opens the form from inside a page.
 */

type BookRef = { slug: string; title: string };

let book: BookRef | null = null;
let opener: (() => void) | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (fn: () => void) => (listeners.add(fn), () => void listeners.delete(fn));

/** Open the feedback form. */
export function openFeedback() {
  opener?.();
}

/** Put on a book page so feedback from it is a suggestion for that book. */
export function FeedbackBook({ slug, title }: BookRef) {
  useEffect(() => {
    book = { slug, title };
    emit();
    return () => {
      if (book?.slug === slug) book = null;
      emit();
    };
  }, [slug, title]);
  return null;
}

/** "Suggest a change" as a link-styled button inside a sentence; opens the form. */
export function SuggestChangeButton({ children = "Suggest a change" }: { children?: React.ReactNode }) {
  return (
    <button type="button" className="link" onClick={openFeedback}>
      {children}
    </button>
  );
}

function IconFeedback({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M4 5.5h16v10H10l-4.5 3.5v-3.5H4z" />
      <path d="M8 9.5h8M8 12.5h5" />
    </svg>
  );
}

export function Feedback() {
  const path = usePathname();
  const b = useSyncExternalStore(subscribe, () => book, () => null);
  const dialog = useRef<HTMLDialogElement>(null);
  // A fresh form each time it opens after a send, so the thank-you doesn't stick.
  const [round, setRound] = useState(0);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    opener = () => {
      if (dialog.current?.open) return;
      if (sent) {
        setRound((r) => r + 1);
        setSent(false);
      }
      dialog.current?.showModal();
    };
    return () => {
      opener = null;
    };
  }, [sent]);

  const label = b ? "Suggest a change" : "Feedback";
  return (
    <div className="print:hidden">
      <button
        type="button"
        onClick={openFeedback}
        className="fixed top-1/2 left-0 z-40 hidden -translate-y-1/2 items-center gap-2 rounded-r-md band px-2 py-3 text-sm font-semibold shadow-md ring-1 ring-page transition-colors hover:bg-fg md:flex"
      >
        <span className="rotate-180 [writing-mode:vertical-rl]">Feedback</span>
      </button>
      <button
        type="button"
        onClick={openFeedback}
        aria-label="Feedback"
        className="fixed bottom-4 left-4 z-40 flex size-11 items-center justify-center rounded-full band shadow-md ring-2 ring-page md:hidden"
      >
        <IconFeedback />
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="feedback-h"
        className="m-auto max-h-[calc(100dvh-2rem)] w-[min(34rem,calc(100vw-2rem))] overflow-y-auto rounded-lg border border-line bg-page p-6 text-fg backdrop:bg-fg/40"
        onClick={(e) => e.target === dialog.current && dialog.current?.close()}
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id="feedback-h" className="text-heading">
            {b ? <>Suggest a change to <em className="not-italic">{b.title}</em></> : label}
          </h2>
          <button type="button" className="btn-secondary btn-sm shrink-0" onClick={() => dialog.current?.close()}>
            Close
          </button>
        </div>
        <FeedbackForm key={`${round}-${b?.slug ?? path}`} book={b} path={path} onSent={() => setSent(true)} />
      </dialog>
    </div>
  );
}

function FeedbackForm({ book: b, path, onSent }: { book: BookRef | null; path: string; onSent: () => void }) {
  const [state, action, pending] = useActionState<SuggestState, FormData>(suggestChange, { status: "idle", message: "" });
  useEffect(() => {
    if (state.status === "ok") onSent();
  }, [state.status, onSent]);

  if (state.status === "ok")
    return (
      <div role="status" className="mt-4">
        <p className="serif text-subheading">Thank you.</p>
        <p className="mt-1 text-fg-muted">{state.message}</p>
      </div>
    );

  const sections = b ? SUGGEST_SECTIONS : FEEDBACK_SECTIONS;
  return (
    <>
      <p className="mt-2 text-sm text-fg-muted">
        {b
          ? "Spot a mistake, or have a better question for clubs? Tell us. No account needed."
          : "Something broken, confusing or missing? An idea? Tell us. No account needed."}
      </p>
      <form action={action} className="mt-4 space-y-4" noValidate>
        {b && <input type="hidden" name="slug" value={b.slug} />}
        {b && <input type="hidden" name="title" value={b.title} />}
        <input type="hidden" name="path" value={path} />
        <div>
          <label htmlFor="fb-section" className="label">{b ? "Which part?" : "What is it about?"}</label>
          <select id="fb-section" name="section" className="field" defaultValue={sections[0]}>
            {sections.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="fb-body" className="label">{b ? "What should change?" : "Tell us"}</label>
          <textarea id="fb-body" name="body" rows={4} maxLength={2000} required className="field" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="fb-name" className="label">Your name{b ? ", for the credit" : ""} (optional)</label>
            <input id="fb-name" name="name" maxLength={80} autoComplete="name" className="field" />
          </div>
          <div>
            <label htmlFor="fb-email" className="label">Email, if you&rsquo;d like a reply (optional)</label>
            <input id="fb-email" name="email" type="email" maxLength={254} autoComplete="email" className="field" />
          </div>
        </div>
        <div aria-hidden="true" className="absolute -left-[9999px]">
          <label htmlFor="fb-website">Leave this empty</label>
          <input id="fb-website" name="website" tabIndex={-1} autoComplete="off" />
        </div>
        {state.status === "error" && <p role="alert" className="font-semibold">{state.message}</p>}
        <button disabled={pending} className="btn-primary">{pending ? "Sending…" : b ? "Send suggestion" : "Send feedback"}</button>
      </form>
    </>
  );
}
