"use client";

import { useMemo, useState } from "react";
import { BookRow, LISTS, LIST_BY_ID, PAGE, ShowMore, listName, useCatalog, useDismiss, type CatalogProps } from "@/components/book/Catalog";

const GROUPS: { title: string; ids: string[] }[] = [
  { title: "Clubs", ids: ["clubs"] },
  { title: "Foundation", ids: LISTS.filter((l) => l.id === "21cpf").map((l) => l.id) },
  { title: "For adults", ids: LISTS.filter((l) => l.id !== "21cpf" && l.id !== "clubs" && l.audience !== "kids").map((l) => l.id) },
  { title: "For kids", ids: LISTS.filter((l) => l.audience === "kids").map((l) => l.id) },
];

/**
 * /lists is about the lists (Jordan, 11 Dec): choose the ones you trust and books rank by how many of them agree.
 * Searching and filtering by genre, era, length and so on live on /books.
 */
export function ListsClient(props: CatalogProps) {
  const { books } = useCatalog(props);
  const [on, setOn] = useState<Set<string>>(() => new Set(LISTS.map((l) => l.id)));
  const [shown, setShown] = useState(PAGE);
  const [open, setOpen] = useState<string | null>(null);

  const ranked = useMemo(
    () =>
      books
        .map((b) => ({ b, hits: b.l.filter((id) => on.has(id)) }))
        .filter(({ hits }) => hits.length > 0)
        .sort((x, y) => y.hits.length - x.hits.length || y.b.l.length - x.b.l.length || x.b.t.localeCompare(y.b.t)),
    [books, on],
  );

  const toggle = (id: string) => {
    setShown(PAGE);
    setOn((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  };
  const setGroup = (ids: string[], value: boolean) => {
    setShown(PAGE);
    setOn((s) => {
      const n = new Set(s);
      ids.forEach((id) => (value ? n.add(id) : n.delete(id)));
      return n;
    });
  };

  return (
    <div className="mt-8">
      {/* The count sits at the right of the list dropdowns, as "1,789 books" does on /books (Jordan, 11 Dec). */}
      <section aria-labelledby="choose" className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <h2 id="choose" className="sr-only">Choose lists</h2>
        <ListPicker on={on} open={open} setOpen={setOpen} toggle={toggle} setGroup={setGroup} />
        <p className="text-sm text-fg-muted sm:ml-auto" aria-live="polite">
          {ranked.length.toLocaleString()} {ranked.length === 1 ? "book" : "books"} on {on.size} of {LISTS.length} lists
        </p>
      </section>

      {on.size === 0 ? (
        <p className="mt-8">Turn on at least one list to see books.</p>
      ) : (
        <ol className="mt-4">
          {ranked.slice(0, shown).map(({ b, hits }, i) => (
            <BookRow
              key={b.id}
              b={b}
              rank={i + 1}
              lists={<><strong>On {hits.length} of your {on.size} lists:</strong>{" "}<span className="text-fg-muted">{hits.map(listName).join(" · ")}</span></>}
            />
          ))}
        </ol>
      )}
      <ShowMore shown={shown} total={ranked.length} more={() => setShown((s) => s + PAGE * 2)} />

      <section className="mt-14" aria-labelledby="sources">
        <h2 id="sources" className="text-heading">Where the lists come from</h2>
        <p className="mt-2 max-w-2xl text-fg-muted">
          We link to each list rather than copy it. Amazon links carry no affiliate tags; we earn nothing from them.
        </p>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {LISTS.filter((l) => l.id !== "clubs").map((l) => (
            <li key={l.id} className="text-sm">
              {l.url ? <a href={l.url} className="link" rel="noopener">{l.name}</a> : <span className="font-semibold">{l.name}</span>}
              <span className="text-fg-muted">, {l.by}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

type PickerProps = {
  on: Set<string>;
  open: string | null;
  setOpen: (v: string | null) => void;
  toggle: (id: string) => void;
  setGroup: (ids: string[], value: boolean) => void;
};

function ListPicker({ on, open, setOpen, toggle, setGroup }: PickerProps) {
  const ref = useDismiss(open !== null, () => setOpen(null));

  return (
    <div ref={ref} className="relative flex flex-wrap gap-2">
      {GROUPS.map((g) => {
        const count = g.ids.filter((id) => on.has(id)).length;
        const isOpen = open === g.title;
        const panelId = `lists-${g.title.replace(/\s+/g, "-").toLowerCase()}`;
        const summary = count === g.ids.length ? (g.ids.length === 1 ? "on" : "all on") : count === 0 ? "off" : `${count} of ${g.ids.length}`;
        return (
          <div key={g.title} className="flex-auto sm:relative sm:flex-none">
            <button
              type="button"
              aria-expanded={isOpen}
              aria-controls={panelId}
              onClick={() => setOpen(isOpen ? null : g.title)}
              className={`chip w-full justify-start px-3 text-sm font-normal ${count > 0 ? "border-fg" : "text-fg-muted"}`}
            >
              <span className="font-semibold">{g.title}</span>
              <span className={isOpen ? undefined : "text-fg-muted"}>{summary}</span>
              <svg aria-hidden="true" viewBox="0 0 12 12" className={`ml-auto h-3 w-3 shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`}>
                <path d="M2 4.5 6 8.5 10 4.5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            {isOpen && (
              <div
                id={panelId}
                className="absolute left-0 right-0 z-30 mt-2 max-h-[70vh] overflow-y-auto rounded-lg border-[1.5px] border-fg bg-surface shadow-lg sm:right-auto sm:w-[28rem]"
              >
                {g.ids.length > 1 && (
                  <div /* section-edge */ className="sticky top-0 flex items-center justify-between gap-3 border-b border-line bg-surface px-4 py-2">
                    <span className="text-sm font-semibold">{g.title}</span>
                    <span className="flex gap-4 text-sm">
                      <button type="button" className="link min-h-9" onClick={() => setGroup(g.ids, true)}>All on</button>
                      <button type="button" className="link min-h-9" onClick={() => setGroup(g.ids, false)}>All off</button>
                    </span>
                  </div>
                )}
                <ul className="py-1">
                  {g.ids.map((id) => {
                    const l = LIST_BY_ID.get(id)!;
                    return (
                      <li key={id}>
                        <label className="flex min-h-11 cursor-pointer items-start gap-3 px-4 py-2 hover:bg-page">
                          <input
                            type="checkbox"
                            checked={on.has(id)}
                            onChange={() => toggle(id)}
                            className="check mt-0.5"
                          />
                          <span className="text-sm leading-snug">
                            <span className="font-semibold">{l.name}</span>
                            <span className="text-fg-muted"> · {l.by}</span>
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
                {g.ids.length === 1 && LIST_BY_ID.get(g.ids[0])?.note && (
                  <p /* section-edge */ className="border-t border-line px-4 py-3 text-sm text-fg-muted">{LIST_BY_ID.get(g.ids[0])!.note}</p>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
