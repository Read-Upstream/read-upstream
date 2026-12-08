"use client";

import { useMemo, useState } from "react";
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
      <section aria-labelledby="choose" className="space-y-5">
        <h2 id="choose" className="sr-only">Choose lists</h2>
        {GROUPS.map((g) => (
          <div key={g.title}>
            <div className="mb-2 flex items-baseline justify-between gap-3">
              <h3 className="eyebrow">{g.title}</h3>
              {g.ids.length > 1 && (
                <span className="flex gap-3 text-sm">
                  <button type="button" className="min-h-8 font-semibold underline" onClick={() => setGroup(g.ids, true)}>All on</button>
                  <button type="button" className="min-h-8 font-semibold underline" onClick={() => setGroup(g.ids, false)}>All off</button>
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {g.ids.map((id) => {
                const l = BY_ID.get(id)!;
                const active = on.has(id);
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggle(id)}
                    className={`min-h-10 rounded-full border-[1.5px] px-3 py-1.5 text-left text-sm leading-tight ${
                      active ? "border-ink bg-ink text-paper" : "border-stream bg-card text-ink"
                    }`}
                  >
                    <span className="font-semibold">{l.name}</span>
                    <span className={`hidden sm:inline ${active ? "text-paper" : "text-muted"}`}> · {l.by}</span>
                  </button>
                );
              })}
            </div>
            {g.title === "Foundation" && BY_ID.get("21cpf")?.note && (
              <p className="mt-2 max-w-3xl text-sm text-muted">{BY_ID.get("21cpf")!.note}</p>
            )}
          </div>
        ))}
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
