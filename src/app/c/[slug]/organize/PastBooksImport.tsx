"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { previewPastBooksAction, savePastBooksAction, type PastBookSave } from "@/app/club-actions";
import type { OrganizerData as OrganizerView } from "@/lib/organizer";
import type { PastBookRow } from "@/lib/past-books";
import { isKidsClub } from "@/lib/clubs";
import { todayISO } from "@/lib/dates";
import { BookPicker } from "@/components/BookPicker";
import { Cover } from "@/components/Cover";
import { ShelfIcon } from "@/components/ClubIcons";

type Auth = { slug: string; key: string };
type Row = PastBookRow & { keep: boolean; changing: boolean };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const EXAMPLE = `e.g.
Endurance by Alfred Lansing, June 2018
Unbroken, July 2018
East of Eden - Steinbeck - Sept 2018`;

/**
 * A club's reading history from before it came here (Jordan, 11 Dec): paste a list from anywhere, check the books
 * we found and the month and year of each, then save. Each book becomes a past meeting on the club page.
 */
export function PastBooksImport({ auth, view, setView }: { auth: Auth; view: OrganizerView; setView: (v: OrganizerView) => void }) {
  const [step, setStep] = useState<"closed" | "paste" | "check">("closed");
  const [text, setText] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState("");
  const [added, setAdded] = useState(0);
  const [pending, start] = useTransition();
  const c = view.chapter;
  const today = todayISO();
  const thisYear = Number(today.slice(0, 4));
  const thisMonth = Number(today.slice(5, 7));

  const isFuture = (r: Row) => r.year !== null && r.month !== null && (r.year > thisYear || (r.year === thisYear && r.month > thisMonth));
  const ticked = rows.filter((r) => r.keep);
  const missing = ticked.filter((r) => !r.month || !r.year || r.year < 1900 || isFuture(r));
  const update = (i: number, patch: Partial<Row>) => setRows((rs) => rs.map((r, k) => (k === i ? { ...r, ...patch } : r)));

  function find() {
    setError("");
    start(async () => {
      try {
        const r = await previewPastBooksAction(auth, text);
        if (!r.ok) return setError(r.error);
        setRows(r.rows.map((x) => ({ ...x, keep: !x.already, changing: false })));
        setStep("check");
      } catch {
        setError("We couldn't read that list. Check your connection and try again.");
      }
    });
  }

  function save() {
    setError("");
    const books: PastBookSave[] = ticked.map((r) => ({ title: r.title, author: r.author, cover: r.cover, month: r.month!, year: r.year! }));
    start(async () => {
      try {
        const r = await savePastBooksAction(auth, books);
        if (!r.ok) return setError(r.error);
        setView(r.view);
        setAdded(books.length);
        setRows([]);
        setText("");
        setStep("closed");
      } catch {
        setError("We couldn't save that. Check your connection and try again.");
      }
    });
  }

  return (
    <section className="mt-10" aria-labelledby="pastbooks">
      <div className="flex items-center gap-2">
        <ShelfIcon size={28} />
        <h2 id="pastbooks" className="text-heading">Your reading history</h2>
      </div>

      {step === "closed" && (
        <div className="mt-3">
          <p className="text-fg-muted">
            Been meeting for years? Paste the books you&rsquo;ve read together and your club page lists every one.
          </p>
          {added > 0 && (
            <p role="status" className="mt-2">
              Added {added} {added === 1 ? "book" : "books"}. <Link href={`/c/${c.slug}#past`} className="link">See them on your club page</Link>.
            </p>
          )}
          <button type="button" onClick={() => setStep("paste")} className="btn-secondary mt-3">
            {added > 0 ? "Add more past books" : "Add your reading history"}
          </button>
        </div>
      )}

      {step === "paste" && (
        <div className="card mt-4 space-y-4 p-5">
          <p>
            Paste your list from anywhere: a spreadsheet, a Goodreads shelf, an old email or your notes. One book per line
            is easiest. For each book we only need the month and year you read it, and you can fill those in on the next
            step.
          </p>
          <div>
            <label htmlFor="pasthist" className="label">Your books</label>
            <textarea
              id="pasthist"
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={10}
              placeholder={EXAMPLE}
              className="field font-mono text-sm"
              spellCheck={false}
            />
          </div>
          {error && <p role="alert" className="font-semibold">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={pending || !text.trim()} onClick={find} className="btn-primary">
              {pending ? "Finding your books…" : "Find these books"}
            </button>
            <button type="button" onClick={() => setStep("closed")} className="btn-secondary">Cancel</button>
          </div>
          {pending && <p className="text-sm text-fg-muted">A long list can take up to a minute.</p>}
        </div>
      )}

      {step === "check" && (
        <div className="card mt-4 space-y-4 p-5">
          <div>
            <p className="text-subheading">Check your {rows.length} {rows.length === 1 ? "book" : "books"}</p>
            <p className="help">
              Fix any book we got wrong with Change, set the month and year you read each one, and untick anything that
              shouldn&rsquo;t be there.
            </p>
          </div>
          <ol className="divide-y divide-line">
            {rows.map((r, i) => {
              const bad = r.keep && (!r.month || !r.year || isFuture(r));
              return (
                <li key={i} className={`py-3 ${r.keep ? "" : "opacity-60"}`}>
                  <div className="flex flex-wrap items-start gap-3">
                    <input
                      type="checkbox"
                      checked={r.keep}
                      onChange={(e) => update(i, { keep: e.target.checked })}
                      className="check mt-3"
                      aria-label={`Add ${r.title}`}
                    />
                    <Cover src={r.cover} title={r.title} author={r.author} className="w-10 shrink-0" />
                    <div className="min-w-0 flex-1 basis-40">
                      <p className="serif text-base leading-tight">{r.title}</p>
                      {r.author && <p className="text-sm text-fg-muted">{r.author}</p>}
                      <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-fg-muted">
                        {r.page && <Link href={r.page} target="_blank" className="link">Book page</Link>}
                        {!r.found && <span>Not found in the library catalogs, so it goes in as you typed it</span>}
                        {r.already && <span className="font-semibold text-fg">Already on your club&rsquo;s list</span>}
                        <button type="button" onClick={() => update(i, { changing: !r.changing })} className="link">
                          {r.changing ? "Keep this book" : "Change"}
                        </button>
                      </p>
                    </div>
                    <div className="ml-auto flex shrink-0 gap-1">
                      <select
                        aria-label={`Month you read ${r.title}`}
                        value={r.month ?? ""}
                        onChange={(e) => update(i, { month: e.target.value ? Number(e.target.value) : null })}
                        className={`field w-28 px-2 ${bad && !r.month ? "border-accent" : ""}`}
                      >
                        <option value="">Month</option>
                        {MONTHS.map((m, k) => (
                          <option key={m} value={k + 1}>{m}</option>
                        ))}
                      </select>
                      <input
                        aria-label={`Year you read ${r.title}`}
                        type="number"
                        inputMode="numeric"
                        min={1900}
                        max={thisYear}
                        placeholder="e.g. 2019"
                        value={r.year ?? ""}
                        onChange={(e) => update(i, { year: e.target.value ? Number(e.target.value) : null })}
                        className={`field w-24 px-2 ${bad && !r.year ? "border-accent" : ""}`}
                      />
                    </div>
                  </div>
                  {r.changing && (
                    <div className="mt-3 sm:ml-8">
                      <BookPicker
                        forKids={isKidsClub(c.audience)}
                        showTop={false}
                        value={null}
                        onPick={(b) =>
                          b &&
                          update(i, { title: b.title, author: b.author || null, cover: b.cover ?? null, page: null, found: true, changing: false })
                        }
                      />
                    </div>
                  )}
                  {bad && (
                    <p className="mt-1 text-sm font-semibold sm:ml-8">
                      {isFuture(r) ? "That month hasn’t happened yet." : "Pick the month and year you read it."}
                    </p>
                  )}
                </li>
              );
            })}
          </ol>
          {error && <p role="alert" className="font-semibold">{error}</p>}
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" disabled={pending || !ticked.length || missing.length > 0} onClick={save} className="btn-primary">
              {pending ? "Saving…" : `Save ${ticked.length} ${ticked.length === 1 ? "book" : "books"}`}
            </button>
            <button type="button" onClick={() => setStep("paste")} className="btn-secondary">Back to the list</button>
            <button type="button" onClick={() => { setRows([]); setStep("closed"); }} className="btn-quiet">Cancel</button>
          </div>
          {missing.length > 0 && (
            <p className="text-sm text-fg-muted">
              {missing.length} {missing.length === 1 ? "book still needs" : "books still need"} a month and year.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
