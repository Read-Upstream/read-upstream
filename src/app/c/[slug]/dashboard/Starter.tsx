import Link from "next/link";
import type { ReactNode } from "react";
import type { Dashboard, Starter as StarterData, Step } from "@/lib/dashboard";
import { formatDate } from "@/lib/dates";
import { CopyShare } from "@/components/CopyShare";

/** The dashboard for a club still in its first few meetings: what to do next, and whether it's taking hold. */
export function Starter({
  d,
  s,
  slug,
  organize,
  inviteUrl,
  clubName,
  idp = "",
  history,
}: {
  d: Dashboard;
  s: StarterData;
  slug: string;
  organize: string;
  inviteUrl: string;
  /** Keeps heading ids unique when several clubs share a page (My Events). */
  idp?: string;
  clubName: string;
  /** The Meetings table (every past meeting), drawn under Getting started and Who's in. */
  history?: ReactNode;
}) {
  const done = s.steps.filter((x) => x.done).length;
  const href = (h: Step["href"]) =>
    h === "next" && d.next ? `/c/${slug}/m/${d.next.number}` : `${organize}#${h === "invite" ? "members" : h === "next" ? "meetings" : h}`;
  return (
    <>
      <div className="mt-6 grid gap-4">
        {/* Folds shut, like Show more elsewhere (Jordan, 11 Dec): the progress stays visible on the folded card.
            Gone once every step is done (Jordan, 12 Dec): a finished checklist is clutter. */}
        {done < s.steps.length && (
        <details className="disclosure" aria-labelledby={`steps${idp}`}>
          <summary>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-baseline justify-between gap-2">
                <span id={`steps${idp}`} className="serif text-heading font-normal">Getting started</span>
                <span className="text-sm font-normal text-fg-muted">{done} of {s.steps.length} done</span>
              </span>
              <span className="mt-2 block h-2 rounded-full bg-line" role="progressbar" aria-valuemin={0} aria-valuemax={s.steps.length} aria-valuenow={done} aria-label="Steps done">
                <span className="block h-2 rounded-full bg-accent" style={{ width: `${(done / s.steps.length) * 100}%` }} />
              </span>
            </span>
          </summary>
          <ul>
            {s.steps.map((x) => (
              <li key={x.label} className="flex gap-3 py-3">
                <span
                  aria-hidden="true"
                  className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-[1.5px] ${x.done ? "border-fg bg-fg text-page" : "border-line-strong"}`}
                >
                  {x.done && (
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12l5 5 9-10" />
                    </svg>
                  )}
                </span>
                <span className="min-w-0">
                  <span className="sr-only">{x.done ? "Done: " : "To do: "}</span>
                  {x.done || x.actionable === false ? (
                    <span className={x.done ? "text-fg-muted line-through decoration-line-strong" : "text-fg"}>{x.label}</span>
                  ) : (
                    <Link href={href(x.href)} className="link">{x.label}</Link>
                  )}
                  {!x.done && <span className="mt-0.5 block text-sm text-fg-muted">{x.hint}</span>}
                </span>
              </li>
            ))}
          </ul>
        </details>
        )}

        <section aria-labelledby={`whos-in${idp}`} className="card p-5">
          <h2 id={`whos-in${idp}`} className="text-heading">Who&rsquo;s in</h2>
          <p className="mt-1 text-fg-muted">
            {d.growth.total} {d.growth.total === 1 ? "member" : "members"}
            {d.signups ? ` · ${d.signups.total} email ${d.signups.total === 1 ? "sign-up" : "sign-ups"}` : ""}
          </p>
          <div className="mt-4">
            <p className="text-sm">Invite people with this link. It adds them to {clubName}.</p>
            <CopyShare url={inviteUrl} shareLabel="Share invite link" copyLabel="Copy invite link" className="mt-2" secondary />
          </div>
          {s.newest.length > 0 && (
            <>
              <p className="text-sm font-semibold mt-5">Newest members</p>
              <ul className="mt-1 text-sm">
                {s.newest.map((m) => (
                  <li key={m.name + m.joined} className="flex justify-between gap-3 py-2">
                    <span>{m.name}</span>
                    <span className="text-fg-muted">{formatDate(m.joined, { weekday: false })}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
          {s.signupsLatest.length > 0 && (
            <>
              <p className="text-sm font-semibold mt-5">Latest sign-ups</p>
              <ul className="mt-1 text-sm">
                {s.signupsLatest.map((x) => (
                  <li key={x.label + x.at} className="flex justify-between gap-3 py-2">
                    <span className="min-w-0 truncate">{x.label}</span>
                    <span className="shrink-0 text-fg-muted">{formatDate(x.at, { weekday: false })}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-sm text-fg-muted">
                Sign-ups aren&rsquo;t members until they join. A personal note with the invite link is the best way to turn one into the other.
              </p>
            </>
          )}
        </section>
      </div>

      {history}

      {s.signs.length > 0 && (
        <section aria-labelledby={`signs${idp}`} className="card mt-6 p-5">
          <h2 id={`signs${idp}`} className="text-heading">Early signs</h2>
          <ul className="mt-3 grid gap-4 md:grid-cols-2">
            {s.signs.map((x) => (
              <li key={x.label} className="flex gap-3">
                <span
                  aria-hidden="true"
                  className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    x.good === true ? "bg-fg text-page" : x.good === false ? "bg-accent text-on-accent" : "bg-line text-fg"
                  }`}
                >
                  {x.good === true ? "✓" : x.good === false ? "!" : "…"}
                </span>
                <span>
                  <span className="block font-semibold">
                    {x.label}
                    <span className="sr-only">{x.good === true ? ": looking good" : x.good === false ? ": worth a look" : ": not yet"}</span>
                  </span>
                  <span className="block text-sm text-fg-muted">{x.detail}</span>
                  {x.tip && <span className="mt-1 block text-sm">{x.tip}</span>}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="mt-6 text-sm text-fg-muted">
        After your 4th meeting, this page fills out with attendance over time, reading history, member streaks and more.
      </p>
    </>
  );
}
