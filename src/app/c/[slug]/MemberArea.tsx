"use client";

import { useEffect, useState, useSyncExternalStore, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { proposeBook, voteProposal, withdrawProposal } from "@/app/member-actions";
import type { Proposal } from "@/lib/members";
import type { Pick } from "@/lib/switchups";
import { SITE } from "@/lib/site";
import { BookPicker, type PickedBook } from "@/components/BookPicker";
import { Cover } from "@/components/Cover";
import { CopyShare } from "@/components/CopyShare";
import { ListIcon, ShareIcon } from "@/components/ClubIcons";
import { HomeScreenSteps } from "@/components/HomeScreenSteps";
import { QR_COLORS } from "@/design/brand";

const noop = () => () => {};
const useOrigin = () => useSyncExternalStore(noop, () => window.location.origin, () => SITE.url);

/** Invite by link or QR code. Shared by members (when allowed) and organizers. */
export function InvitePanel({ slug, code, clubName }: { slug: string; code: string; clubName: string }) {
  const origin = useOrigin();
  const url = `${origin}/c/${slug}/join?i=${encodeURIComponent(code)}`;
  const [show, setShow] = useState(false);
  const [qr, setQr] = useState<string | null>(null);
  useEffect(() => {
    if (!show) return;
    QRCode.toDataURL(url, { margin: 1, width: 320, color: QR_COLORS })
      .then(setQr)
      .catch(() => setQr(null));
  }, [show, url]);
  return (
    <div>
      <p className="text-sm">Send this link, or let them scan the code from your phone. It takes them straight to joining.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <CopyShare url={url} title={clubName} text={`Join me at ${clubName} on Read Upstream:`} shareLabel="Send invite" copyLabel="Copy invite link" className="contents" />
        <button type="button" onClick={() => setShow((s) => !s)} className="btn-secondary">
          {show ? "Hide QR code" : "Show QR code"}
        </button>
      </div>
      {show && qr && <img src={qr} alt={`QR code to join ${clubName}`} width={240} height={240} className="mx-auto mt-4 rounded-md" />}
    </div>
  );
}

export function ProposalList({
  proposals,
  canRemove,
  onRemove,
  extra,
}: {
  proposals: Proposal[];
  canRemove: (p: Proposal) => boolean;
  onRemove: (p: Proposal) => void;
  extra?: (p: Proposal) => React.ReactNode;
}) {
  if (!proposals.length) return <p className="text-fg-muted">No books proposed yet.</p>;
  return (
    <ul className="space-y-3">
      {proposals.map((p) => (
        <li key={p.id} className="flex gap-3">
          <Cover src={p.cover_url} title={p.title} author={p.author} className="w-12 text-[6px]" />
          <div className="min-w-0 flex-1">
            <p className="serif text-lg leading-tight">{p.title}</p>
            {p.author && <p className="text-sm text-fg-muted">{p.author}</p>}
            {p.note && <p className="mt-1 text-sm">&ldquo;{p.note}&rdquo;</p>}
            <p className="mt-0.5 text-xs text-fg-muted">Proposed by {p.by ?? "a former member"}</p>
            <div className="mt-1 flex flex-wrap items-center gap-3">
              {extra?.(p)}
              {canRemove(p) && (
                <button type="button" onClick={() => onRemove(p)} className="link text-sm">
                  Withdraw
                </button>
              )}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function MemberArea({
  slug,
  clubName,
  proposals,
  myId,
  isOrganizer,
  inviteCode,
  forKids,
  memberCount,
  joined,
  voting = false,
  together = false,
  picks = [],
  cap = null,
}: {
  slug: string;
  clubName: string;
  proposals: Proposal[];
  myId: string;
  isOrganizer: boolean;
  inviteCode: string | null;
  forKids: boolean;
  memberCount: number;
  joined: boolean;
  /** The club votes on proposed books. */
  voting?: boolean;
  /** The club discusses and decides the next book as a group. */
  together?: boolean;
  picks?: Pick[];
  /** Max open proposals per member; null = no limit. */
  cap?: number | null;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [adding, setAdding] = useState(false);
  const [book, setBook] = useState<PickedBook | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [pickError, setPickError] = useState("");

  function submit() {
    if (!book) return setError("Choose a book first.");
    setError("");
    start(async () => {
      const r = await proposeBook(slug, { title: book.title, author: book.author, note });
      if (!r.ok) return setError(r.error);
      setBook(null);
      setNote("");
      setAdding(false);
      router.refresh();
    });
  }

  return (
    <section className="mt-10 space-y-6" aria-labelledby="members-area">
      {joined && (
        <div className="card border-accent p-5" role="status">
          <p className="serif text-heading">Welcome to {clubName}.</p>
          <p className="mt-1">You&rsquo;re in. Add the next meeting to your calendar, and propose a book whenever one comes to mind.</p>
        </div>
      )}

      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="members-area" className="text-heading">For members</h2>
        <p className="text-sm text-fg-muted">
          {memberCount} {memberCount === 1 ? "member" : "members"} · you&rsquo;re {isOrganizer ? "an organizer" : "a member"}
          {isOrganizer && (
            <>
              {" · "}
              <Link href={`/c/${slug}/organize`} className="link">Organizer tools</Link>
            </>
          )}
        </p>
      </div>

      <div className="card p-5">
        <div className="flex items-center gap-2">
          <ListIcon size={26} />
          <h3 className="text-subheading">Proposed books</h3>
        </div>
        <p className="mt-1 text-sm text-fg-muted">
          Ideas for what to read next. {voting
            ? "Vote for the ones you want to read. You can vote for as many as you like; the organizer makes the pick."
            : together
              ? "Bring them to the meeting; we discuss and decide the next book as a group."
              : isOrganizer
                ? "Make one the next book from your organizer tools."
                : "The organizer picks the next book."}
          {cap != null ? ` You can have up to ${cap} proposed at a time.` : ""}
        </p>
        <div className="mt-4">
          <ProposalList
            proposals={voting ? [...proposals].sort((a, b) => b.voter_ids.length - a.voter_ids.length) : proposals}
            extra={
              voting
                ? (p) => {
                    const mine = p.voter_ids.includes(myId);
                    return (
                      <button
                        type="button"
                        className="chip min-h-10 px-3 text-sm"
                        aria-pressed={mine}
                        disabled={pending}
                        onClick={() =>
                          start(async () => {
                            const r = await voteProposal(slug, p.id, !mine);
                            if (!r.ok) setError(r.error);
                            router.refresh();
                          })
                        }
                      >
                        {mine ? "Voted" : "Vote"} · {p.voter_ids.length}
                      </button>
                    );
                  }
                : undefined
            }
            canRemove={(p) => p.by_id === myId || isOrganizer}
            onRemove={(p) =>
              start(async () => {
                await withdrawProposal(slug, p.id);
                router.refresh();
              })
            }
          />
        </div>
        {adding ? (
          <div className="mt-5 space-y-4 border-t border-line pt-5">
            <BookPicker forKids={forKids} value={book} onPick={setBook} />
            <div>
              <label htmlFor="pnote" className="label">Why this one? <span className="font-normal text-fg-muted">(optional)</span></label>
              <input id="pnote" value={note} onChange={(e) => setNote(e.target.value)} maxLength={280} className="field" />
            </div>
            {error && <p role="alert" className="font-semibold">{error}</p>}
            <div className="flex gap-2">
              <button type="button" disabled={pending} onClick={submit} className="btn-primary">
                {pending ? "Adding…" : "Propose this book"}
              </button>
              <button type="button" onClick={() => setAdding(false)} className="btn-secondary">Cancel</button>
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => setAdding(true)} className="btn-primary mt-5">Propose a book</button>
        )}
      </div>

      {picks.length > 0 && (
        <div className="card p-5">
          <h3 className="text-subheading">This week&rsquo;s switch-up picks</h3>
          <p className="mt-1 text-sm text-fg-muted">Six books for the kinds your club has read least of lately. New ones every Monday.</p>
          <ul className="mt-3 divide-y divide-line">
            {picks.map((p) => {
              const already = proposals.some((x) => x.title === p.title);
              return (
                <li key={p.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3">
                  <span className="min-w-0 flex-1">
                    <span className="serif block text-lg leading-tight">{p.title}</span>
                    <span className="block text-sm text-fg-muted">{p.author}</span>
                    <span className="block text-xs text-fg-muted">{p.reason}</span>
                  </span>
                  <button
                    type="button"
                    disabled={pending || already}
                    onClick={() =>
                      start(async () => {
                        const r = await proposeBook(slug, { title: p.title, author: p.author, note: "From this week's switch-up picks" });
                        if (!r.ok) setPickError(r.error);
                        else setPickError("");
                        router.refresh();
                      })
                    }
                    className="btn-secondary min-h-10 px-3 text-sm"
                  >
                    {already ? "Proposed" : "Propose"}
                  </button>
                </li>
              );
            })}
          </ul>
          {pickError && <p role="alert" className="mt-2 font-semibold">{pickError}</p>}
        </div>
      )}

      {inviteCode && (
        <div className="card p-5">
          <div className="flex items-center gap-2">
            <ShareIcon size={26} />
            <h3 className="text-subheading">Invite someone</h3>
          </div>
          <div className="mt-2">
            <InvitePanel slug={slug} code={inviteCode} clubName={clubName} />
          </div>
        </div>
      )}

      {joined && <HomeScreenSteps compact />}
    </section>
  );
}
