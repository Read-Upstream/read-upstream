"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { claimPastMeetings } from "@/app/member-actions";
import { EditActions, Fact, SavedFacts } from "@/components/Saved";

export type PastRow = { number: number; title: string; author: string | null; when: string; came: boolean; finished: boolean; stars: number | null };

const RATINGS = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5];

/** Saved, then edit: the counts and your list read as facts; Edit opens the checklist, Save closes it. */
export function PastClient({ slug, rows }: { slug: string; rows: PastRow[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(rows);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const came = rows.filter((r) => r.came).length;
  const read = rows.filter((r) => r.finished);
  const set = (n: number, patch: Partial<PastRow>) => setDraft((d) => d.map((r) => (r.number === n ? { ...r, ...patch } : r)));

  if (!editing)
    return (
      <SavedFacts onEdit={() => { setDraft(rows); setEditing(true); }} editLabel={came || read.length ? "Edit" : "Start"}>
        <Fact label="Meetings you came to">{came ? `${came} of ${rows.length}` : "None ticked yet"}</Fact>
        <Fact label="Books you read" wide>
          {read.length ? (
            <ul className="list-fish">
              {read.map((r) => (
                <li key={r.number}>
                  <Link href={`/c/${slug}/m/${r.number}`} className="link">{r.title}</Link>
                  {r.stars ? <span className="text-fg-muted"> · rated {r.stars} out of 5</span> : null}
                </li>
              ))}
            </ul>
          ) : (
            "None ticked yet"
          )}
        </Fact>
      </SavedFacts>
    );

  function save() {
    setError("");
    start(async () => {
      const r = await claimPastMeetings(
        slug,
        draft.map(({ number, came, finished, stars }) => ({ number, came, finished, stars })),
      );
      if (!r.ok) return setError(r.error);
      setEditing(false);
      router.refresh();
    });
  }

  return (
    <form
      className="card p-5"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <ul className="space-y-4">
        {draft.map((r) => (
          <li key={r.number} className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <div className="min-w-0 flex-1 basis-60">
              <p className="font-semibold">{r.title}</p>
              <p className="text-sm text-fg-muted">{[r.author, `No. ${r.number}`, r.when].filter(Boolean).join(" · ")}</p>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="check" checked={r.came} onChange={(e) => set(r.number, { came: e.target.checked })} />
              I came
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="check" checked={r.finished} onChange={(e) => set(r.number, { finished: e.target.checked, stars: e.target.checked ? r.stars : null })} />
              I read it
            </label>
            <label className="flex items-center gap-2 text-sm">
              <span className="sr-only">Your rating of {r.title}</span>
              <select
                className="field w-auto py-1"
                disabled={!r.finished}
                value={r.stars ?? ""}
                onChange={(e) => set(r.number, { stars: e.target.value ? Number(e.target.value) : null })}
              >
                <option value="">Rating</option>
                {RATINGS.map((v) => (
                  <option key={v} value={v}>{v} out of 5</option>
                ))}
              </select>
            </label>
          </li>
        ))}
      </ul>
      {error && <p role="alert" className="mt-4 font-semibold">{error}</p>}
      <div className="mt-6">
        <EditActions pending={pending} onCancel={() => setEditing(false)} />
      </div>
    </form>
  );
}
