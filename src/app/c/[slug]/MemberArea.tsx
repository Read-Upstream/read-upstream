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
import { BookCarousel } from "@/components/BookCarousel";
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

const titleKey = (t: string) => t.toLowerCase().replace(/^(the|a|an)\s+/, "").replace(/[^a-z0-9]+/g, "");

function groupProposals(ps: Proposal[]) {
  const out = new Map<string, { items: Proposal[] }>();
  for (const p of ps) {
    const k = titleKey(p.title) || p.id;
    if (!out.has(k)) out.set(k, { items: [] });
    out.get(k)!.items.push(p);
  }
  return [...out.values()];
}

/** "Ann", "Ann and Bo", "Ann, Bo and Cy" */
function listNames(names: string[]) {
  const u = [...new Set(names)];
  return u.length < 3 ? u.join(" and ") : `${u.slice(0, -1).join(", ")} and ${u[u.length - 1]}`;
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
  // One book in the row per title, even when two members proposed it. Clubs that vote: most votes first.
  const groups = groupProposals(voting ? [...proposals].sort((a, b) => b.voter_ids.length - a.voter_ids.length) : proposals);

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
    <section className="mt-12 space-y-10" aria-labelledby="members-area">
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

      <section aria-labelledby="proposed">
        <div className="flex items-center gap-2">
          <ListIcon size={26} />
          <h3 id="proposed" className="text-subheading">Proposed books</h3>
          {groups.length > 0 && <span className="text-fg-muted">· {groups.length}</span>}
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
          {groups.length ? (
            <BookCarousel
              label="Proposed books"
              bleed={false}
              drift
              center={0}
              books={groups.map((g) => {
                const first = g.items[0];
                const mine = g.items.find((p) => p.by_id === myId);
                const removable = mine ?? (isOrganizer ? first : null);
                const voted = g.items.some((p) => p.voter_ids.includes(myId));
                const votes = new Set(g.items.flatMap((p) => p.voter_ids)).size;
                const why = g.items.map((p) => p.note).filter(Boolean) as string[];
                return {
                  t: first.title,
                  a: first.author ?? "",
                  src: g.items.find((p) => p.cover_url)?.cover_url ?? null,
                  note: `Proposed by ${listNames(g.items.map((p) => p.by ?? "a former member"))}`,
                  extra: (
                    <div className="space-y-2">
                      {why.length > 0 && <p className="line-clamp-3 text-xs" title={why.join(" · ")}>&ldquo;{why[0]}&rdquo;</p>}
                      <div className="flex flex-wrap items-center gap-2">
                        {voting && (
                          <button
                            type="button"
                            className="chip min-h-10 px-3 text-sm"
                            aria-pressed={voted}
                            disabled={pending}
                            onClick={() =>
                              start(async () => {
                                const r = await voteProposal(slug, first.id, !voted);
                                if (!r.ok) setError(r.error);
                                router.refresh();
                              })
                            }
                          >
                            {voted ? "Voted" : "Vote"} · {votes}
                          </button>
                        )}
                        {removable && (
                          <button
                            type="button"
                            className="link text-sm"
                            disabled={pending}
                            onClick={() =>
                              start(async () => {
                                await withdrawProposal(slug, removable.id);
                                router.refresh();
                              })
                            }
                          >
                            {mine ? "Withdraw" : "Remove"}
                          </button>
                        )}
                      </div>
                    </div>
                  ),
                };
              })}
            />
          ) : (
            <p className="text-fg-muted">No books proposed yet.</p>
          )}
        </div>
        {adding ? (
          <div className="card mt-5 max-w-form space-y-4 p-5">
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
          <>
            {error && <p role="alert" className="mt-3 font-semibold">{error}</p>}
            <button type="button" onClick={() => setAdding(true)} className="btn-primary mt-4">Propose a book</button>
          </>
        )}
      </section>

      {picks.length > 0 && (
        <section aria-labelledby="switch-up">
          <h3 id="switch-up" className="text-subheading">This week&rsquo;s switch-up picks</h3>
          <p className="mt-1 text-sm text-fg-muted">
            {picks.length} books for the kinds your club has read least of lately. New ones every Monday.
          </p>
          <div className="mt-4">
            <BookCarousel
              label="This week's switch-up picks"
              bleed={false}
              drift
              books={picks.map((p) => {
                const already = proposals.some((x) => x.title.toLowerCase() === p.title.toLowerCase());
                return {
                  t: p.title,
                  a: p.author,
                  src: p.cover,
                  href: p.href ?? undefined,
                  note: p.genre,
                  noteTitle: p.reason,
                  extra: (
                    <button
                      type="button"
                      disabled={pending || already}
                      onClick={() =>
                        start(async () => {
                          const r = await proposeBook(slug, { title: p.title, author: p.author, note: "From this week's switch-up picks" });
                          setPickError(r.ok ? "" : r.error);
                          router.refresh();
                        })
                      }
                      className="btn-secondary btn-sm w-full"
                    >
                      {already ? "Proposed" : "Propose"}
                    </button>
                  ),
                };
              })}
            />
          </div>
          {pickError && <p role="alert" className="mt-2 font-semibold">{pickError}</p>}
        </section>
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
