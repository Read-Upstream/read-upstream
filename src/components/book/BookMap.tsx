import { bookHref, type Book } from "@/lib/books";
import type { MapGraph } from "@/lib/book-map";

function BookList({ books, current }: { books: Book[]; current?: number }) {
  const byTitle = [...books].sort((a, b) => a.t.localeCompare(b.t, "en"));
  return (
    <ul className="list-fish space-y-3 wrap-anywhere" role="list">
      {byTitle.map((b) => (
        <li key={b.id}>
          <a className="link" href={bookHref(b)} aria-current={b.id === current ? "page" : undefined}>
            {b.a ? `${b.t} · ${b.a}` : b.t}
          </a>
        </li>
      ))}
    </ul>
  );
}

/**
 * P20: the map of books. With `focus`, the view crops to the book and its neighbors and labels them;
 * without, it shows everything and labels the most-listed books. Every dot links to its book page.
 */
export function BookMapSvg({ g, focus, labelMin = 6, className = "" }: { g: MapGraph; focus?: number; labelMin?: number; className?: string }) {
  const fi = focus !== undefined ? g.byId.get(focus) : undefined;
  const near = new Set<number>();
  if (fi !== undefined) {
    near.add(fi);
    for (const [a, b] of g.edges) {
      if (a === fi) near.add(b);
      if (b === fi) near.add(a);
    }
  }
  const pts = fi !== undefined ? [...near].map((i) => g.nodes[i]) : g.nodes;
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const pad = fi !== undefined ? 60 : 20;
  let x0 = Math.min(...xs) - pad;
  let y0 = Math.min(...ys) - pad;
  let w = Math.max(...xs) - x0 + pad;
  let h = Math.max(...ys) - y0 + pad;
  if (fi !== undefined) {
    // Keep a wide, not-too-tight frame around the neighborhood.
    const side = Math.max(w, h * 1.6, 260);
    x0 -= (side - w) / 2;
    w = side;
    const hh = side / 1.6;
    y0 -= (hh - h) / 2;
    h = hh;
  }
  const k = w / 700; // one screen pixel at full width, in map units
  // Allow for non-scaling strokes even on a very narrow screen.
  const guard = Math.max(pad, w / 8);
  const rad = (n: number) => (1.2 + Math.sqrt(n) * 1.1) * k * (fi !== undefined ? 1.6 : 1);
  // Labels: the focus book first, then by number of lists; skip any that would overlap one already placed.
  const fs = (fi !== undefined ? 12 : 10) * k;
  const order = g.nodes
    .map((nd, i) => ({ nd, i }))
    .filter(({ nd, i }) => (fi !== undefined ? near.has(i) : nd.book.l.length >= labelMin))
    .sort((a, b) => (a.i === fi ? -1 : b.i === fi ? 1 : b.nd.book.l.length - a.nd.book.l.length));
  const boxes: [number, number, number, number][] = [];
  const labels: { nd: (typeof g.nodes)[number]; i: number; x: number; y: number; fs: number; text: string }[] = [];
  for (const { nd, i } of order) {
    const text = nd.book.t.length > 32 ? nd.book.t.slice(0, 30) + "…" : nd.book.t;
    const x = nd.x + rad(nd.book.l.length) + 3 * k;
    const y = nd.y + fs * 0.35;
    const box: [number, number, number, number] = [x, y - fs, x + text.length * fs * 0.55, y + fs * 0.3];
    if (boxes.some((b) => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1])) continue;
    boxes.push(box);
    labels.push({ nd, i, x, y, fs, text });
  }
  // Offer every book in the list, with the highlighted neighbors first.
  const neighbors: Book[] = [];
  const rest: Book[] = [];
  g.nodes.forEach(({ book }, i) => {
    if (i !== fi && near.has(i)) neighbors.push(book);
    else rest.push(book);
  });

  // Label the native SVG. An explicit img role would make its links children of an atomic image.
  const map = (
    <svg viewBox={`${x0} ${y0} ${w} ${h}`} className={`w-full rounded-md border border-line bg-surface ${className}`} aria-label={fi !== undefined ? "Map of books near this one" : "Map of books linked by shared lists"}>
      {g.edges.map(([a, b], i) => {
        const hot = fi !== undefined && (a === fi || b === fi);
        return (
          <line key={i} x1={g.nodes[a].x} y1={g.nodes[a].y} x2={g.nodes[b].x} y2={g.nodes[b].y}
            stroke={hot ? "var(--fg-muted)" : "var(--line)"} strokeWidth={hot ? 1.5 : 0.75} vectorEffect="non-scaling-stroke" />
        );
      })}
      <g aria-hidden="true">
        {g.nodes.map((nd, i) => {
          const me = i === fi;
          const nb = near.has(i) && !me;
          const r = rad(nd.book.l.length) * (me ? 1.6 : 1);
          // Skip dots well outside the cropped map, keeping all titles in the list.
          if (fi !== undefined && (nd.x + r < x0 - guard || nd.x - r > x0 + w + guard ||
            nd.y + r < y0 - guard || nd.y - r > y0 + h + guard)) return null;
          return (
            <a key={nd.book.id} href={bookHref(nd.book)} tabIndex={-1}>
              <title>{`${nd.book.t}, ${nd.book.a} · ${nd.book.l.length} lists`}</title>
              <circle cx={nd.x} cy={nd.y} r={r}
                fill={me ? "var(--accent)" : nb ? "var(--fg)" : "var(--line-strong)"} stroke="var(--surface)" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
            </a>
          );
        })}
        {labels.map(({ nd, i, x, y, fs, text }) => (
          <text key={`t${nd.book.id}`} x={x} y={y} fontSize={fs} fontWeight={i === fi ? 700 : 500}
            fill="var(--fg)" paintOrder="stroke" stroke="var(--surface)" strokeWidth={3 * k} pointerEvents="none">
            {text}
          </text>
        ))}
      </g>
    </svg>
  );
  return (
    <>
      {map}
      <details className="disclosure mt-4 text-fg motion-reduce:**:transition-none">
        <summary>Books on the map ({g.nodes.length})</summary>
        {neighbors.length > 0 && (
          <>
            <p className="mb-2 font-semibold">Near this book</p>
            <BookList books={neighbors} />
            <p className="mt-4 mb-2 font-semibold">Rest of the map</p>
          </>
        )}
        <BookList books={rest} current={focus} />
      </details>
    </>
  );
}
