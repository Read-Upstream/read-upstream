"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import data from "@/data/books.json";
import { Cover } from "@/components/Cover";
import { coverFromId, coverFromIsbn } from "@/lib/covers";

type List = { id: string; name: string; by: string; url: string | null; audience: string; note?: string };
type Book = {
  id: number; t: string; a: string; y: number | null; l: string[];
  amz?: string; aud?: string; isbn?: string; c?: number; k?: boolean; topic?: string; hrs?: number;
};

const LISTS = data.lists as List[];
const BOOKS = data.books as Book[];
const BY_ID = new Map(LISTS.map((l) => [l.id, l]));
const SHORT: Record<string, string> = {
  "21cpf": "Foundation",
  bestsellers: "Wikipedia bestsellers",
  "britannica-12": "Britannica 12",
  "oedb-50": "OEDb 50",
  bokklubben: "Bokklubben",
  "tjed-children": "TJEd family",
  "tjed-youth": "TJEd youth",
  "tjed-adults": "TJEd adults",
  "aom-100": "Art of Manliness 100",
  peterson: "Peterson",
  "bbc-11": "BBC 11",
  "booktrust-100": "BookTrust 100",
  "nypl-110": "NYPL 110",
  "rd-25": "Reader\u2019s Digest 25",
  "time-100": "TIME 100 kids",
  "reedsy-125": "Reedsy 125",
  "csm-50": "Common Sense 50",
  "ml-novels": "Modern Library novels",
  "ml-nonfiction": "Modern Library nonfiction",
  "time-novels": "TIME novels",
  "nyt-21st": "NYT 21st century",
  "great-american-read": "Great American Read",
  "bbc-big-read": "BBC Big Read",
  newbery: "Newbery Medal",
  caldecott: "Caldecott Medal",
  "time-ya": "TIME YA",
};
const KIDS_LISTS = new Set(LISTS.filter((l) => l.audience === "kids").map((l) => l.id));
const isKids = (b: Book) => (b.k !== undefined ? b.k : b.l.every((id) => KIDS_LISTS.has(id)));

const GROUPS: { title: string; ids: string[] }[] = [
  { title: "Foundation", ids: LISTS.filter((l) => l.id === "21cpf").map((l) => l.id) },
  { title: "For adults", ids: LISTS.filter((l) => l.id !== "21cpf" && l.audience !== "kids").map((l) => l.id) },
  { title: "For kids", ids: LISTS.filter((l) => l.audience === "kids").map((l) => l.id) },
];

const PAGE = 50;

function year(y: number | null) {
  if (y === null || y === undefined) return "";
  return y < 0 ? `${-y} BC` : String(y);
}

export function ListsClient() {
  const [on, setOn] = useState<Set<string>>(() => new Set(LISTS.map((l) => l.id)));
  const [who, setWho] = useState<"all" | "adults" | "kids">("all");
  const [q, setQ] = useState("");
  const [shown, setShown] = useState(PAGE);
  const [open, setOpen] = useState<string | null>(null);

  const ranked = useMemo(() => {
    const query = q.trim().toLowerCase();
    return BOOKS.map((b) => ({ b, hits: b.l.filter((id) => on.has(id)) }))
      .filter(({ hits }) => hits.length > 0)
      .filter(({ b }) => (who === "all" ? true : who === "kids" ? isKids(b) : !isKids(b)))
      .filter(({ b }) => !query || b.t.toLowerCase().includes(query) || b.a.toLowerCase().includes(query))
      .sort((x, y) => y.hits.length - x.hits.length || y.b.l.length - x.b.l.length || x.b.t.localeCompare(y.b.t));
  }, [on, who, q]);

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
      <section aria-labelledby="choose">
        <h2 id="choose" className="sr-only">Choose lists</h2>
        <ListPicker on={on} open={open} setOpen={setOpen} toggle={toggle} setGroup={setGroup} />
      </section>

      <div className="sticky top-0 z-10 -mx-4 mt-6 border-y border-rule bg-paper/95 px-4 py-3 backdrop-blur">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="grid grid-cols-3 gap-1 rounded-md border-[1.5px] border-ink p-1 sm:w-80" role="group" aria-label="Who the books are for">
            {(["all", "adults", "kids"] as const).map((w) => (
              <button
                key={w}
                type="button"
                aria-pressed={who === w}
                onClick={() => { setWho(w); setShown(PAGE); }}
                className={`min-h-10 rounded text-sm font-semibold capitalize ${who === w ? "bg-ink text-paper" : "text-ink"}`}
              >
                {w === "all" ? "All books" : w}
              </button>
            ))}
          </div>
          <label className="sr-only" htmlFor="q">Search titles and authors</label>
          <input id="q" value={q} onChange={(e) => { setQ(e.target.value); setShown(PAGE); }} placeholder="Search titles and authors" className="field sm:max-w-xs" />
          <p className="text-sm text-muted sm:ml-auto" aria-live="polite">
            {ranked.length.toLocaleString()} books on {on.size} of {LISTS.length} lists
          </p>
        </div>
      </div>

      {on.size === 0 ? (
        <p className="mt-8">Turn on at least one list to see books.</p>
      ) : (
        <ol className="mt-4 divide-y divide-rule">
          {ranked.slice(0, shown).map(({ b, hits }, i) => (
            <li key={b.id} className="flex gap-4 py-4">
              <span className="w-7 shrink-0 pt-1 text-right text-sm font-semibold text-muted">{i + 1}</span>
              <Cover src={coverFromId(b.c) ?? coverFromIsbn(b.isbn)} title={b.t} author={b.a} className="w-14 self-start text-[8px] sm:w-16" />
              <div className="min-w-0 flex-1">
                <h3 className="text-lg leading-snug">{b.t}</h3>
                <p className="text-muted">
                  {b.a}
                  {b.y ? `, ${year(b.y)}` : ""}
                  {b.hrs ? ` · ${b.hrs} hours on Audible` : ""}
                </p>
                <p className="mt-1 text-sm">
                  <strong>On {hits.length} of your {on.size} lists:</strong>{" "}
                  <span className="text-muted">{hits.map((id) => SHORT[id] ?? BY_ID.get(id)?.name).join(" · ")}</span>
                </p>
                {(b.aud || b.amz) && (
                  <p className="mt-1 flex gap-4 text-sm font-semibold">
                    {b.aud && <a href={b.aud} className="underline" rel="noopener">Audible</a>}
                    {b.amz && <a href={b.amz} className="underline" rel="noopener">Amazon</a>}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
      {shown < ranked.length && (
        <button type="button" onClick={() => setShown((s) => s + PAGE * 2)} className="btn-secondary mt-4 w-full">
          Show more ({(ranked.length - shown).toLocaleString()} left)
        </button>
      )}

      <section className="mt-14" aria-labelledby="sources">
        <h2 id="sources" className="text-2xl">Where the lists come from</h2>
        <p className="mt-2 max-w-2xl text-muted">
          We link to each list rather than copy it. Amazon links carry no affiliate tags; we earn nothing from them.
        </p>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {LISTS.map((l) => (
            <li key={l.id} className="text-sm">
              {l.url ? <a href={l.url} className="font-semibold underline" rel="noopener">{l.name}</a> : <span className="font-semibold">{l.name}</span>}
              <span className="text-muted">, {l.by}</span>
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
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, setOpen]);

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
              className={`flex min-h-11 w-full items-center gap-2 rounded-md border-[1.5px] px-3 text-sm ${
                isOpen ? "border-ink bg-ink text-paper" : count > 0 ? "border-ink bg-card text-ink" : "border-stream bg-card text-muted"
              }`}
            >
              <span className="font-semibold">{g.title}</span>
              <span className={isOpen ? "text-paper" : "text-muted"}>{summary}</span>
              <svg aria-hidden="true" viewBox="0 0 12 12" className={`ml-auto h-3 w-3 shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`}>
                <path d="M2 4.5 6 8.5 10 4.5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            {isOpen && (
              <div
                id={panelId}
                className="absolute left-0 right-0 z-30 mt-2 max-h-[70vh] overflow-y-auto rounded-lg border-[1.5px] border-ink bg-card shadow-lg sm:right-auto sm:w-[28rem]"
              >
                {g.ids.length > 1 && (
                  <div className="sticky top-0 flex items-center justify-between gap-3 border-b border-rule bg-card px-4 py-2">
                    <span className="eyebrow">{g.title}</span>
                    <span className="flex gap-4 text-sm">
                      <button type="button" className="min-h-9 font-semibold underline" onClick={() => setGroup(g.ids, true)}>All on</button>
                      <button type="button" className="min-h-9 font-semibold underline" onClick={() => setGroup(g.ids, false)}>All off</button>
                    </span>
                  </div>
                )}
                <ul className="py-1">
                  {g.ids.map((id) => {
                    const l = BY_ID.get(id)!;
                    return (
                      <li key={id}>
                        <label className="flex min-h-11 cursor-pointer items-start gap-3 px-4 py-2 hover:bg-paper">
                          <input
                            type="checkbox"
                            checked={on.has(id)}
                            onChange={() => toggle(id)}
                            className="mt-0.5 h-5 w-5 shrink-0 accent-ink"
                          />
                          <span className="text-sm leading-snug">
                            <span className="font-semibold">{l.name}</span>
                            <span className="text-muted"> · {l.by}</span>
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
                {g.title === "Foundation" && BY_ID.get("21cpf")?.note && (
                  <p className="border-t border-rule px-4 py-3 text-sm text-muted">{BY_ID.get("21cpf")!.note}</p>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
