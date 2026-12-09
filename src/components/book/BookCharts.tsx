/** Server-rendered SVG charts for book pages. Colours come from design tokens, so they follow dark mode and print. */

/** How many books sit on each number of lists (one row per list count, most lists at the top), with this book's row highlighted. */
export function ConsensusChart({ histogram, mine }: { histogram: number[]; mine: number }) {
  const rows = histogram.map((n, k) => ({ k, n })).slice(1).reverse(); // index 0 is empty
  const W = 440;
  const L = 64; // room for the y-axis labels
  const R = 48; // room for the count after each bar
  const rowH = 22;
  const H = rows.length * rowH;
  const max = Math.sqrt(Math.max(...rows.map((r) => r.n)));
  const len = (n: number) => (n ? Math.max(3, (Math.sqrt(n) / max) * (W - L - R)) : 0);
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H + 30}`} className="w-full max-w-md" role="img" aria-label={`Books by number of lists. This book is on ${mine}.`}>
        <line x1={L} x2={L} y1={0} y2={H} stroke="var(--line-strong)" />
        {rows.map((r, i) => {
          const y = i * rowH;
          const me = r.k === mine;
          const w = len(r.n);
          return (
            <g key={r.k}>
              <title>{`${r.n.toLocaleString()} ${r.n === 1 ? "book is" : "books are"} on ${r.k} ${r.k === 1 ? "list" : "lists"}`}</title>
              <rect x={0} y={y} width={W} height={rowH} fill="transparent" />
              <text x={L - 10} y={y + rowH / 2 + 4} textAnchor="end" fontSize="12" fill={me ? "var(--fg)" : "var(--fg-muted)"} fontWeight={me ? 700 : 400}>
                {r.k}
              </text>
              {w > 0 && (
                <path
                  d={`M${L},${y + 4} H${L + w - 3} q3,0 3,3 V${y + rowH - 7} q0,3 -3,3 H${L} Z`}
                  fill={me ? "var(--accent)" : "var(--line)"}
                />
              )}
              <text x={L + w + 6} y={y + rowH / 2 + 4} fontSize="11" fill={me ? "var(--fg)" : "var(--fg-muted)"} fontWeight={me ? 700 : 400}>
                {r.n.toLocaleString()}
              </text>
            </g>
          );
        })}
        <text x={L - 10} y={H + 22} textAnchor="end" fontSize="11" fill="var(--fg-muted)">Lists</text>
        <text x={L} y={H + 22} fontSize="11" fill="var(--fg-muted)">Number of books →</text>
      </svg>
      <figcaption className="text-xs text-fg-muted">Each row: how many books are on that many of the 26 lists. Bar length uses a square-root scale so the small rows stay visible.</figcaption>
    </figure>
  );
}

/** The story's mood from first page to last: smoothed sentence sentiment, z-scored. */
export function MoodArc({ points, marks }: { points: number[]; marks: number[] }) {
  const W = 720;
  const H = 180;
  const pad = 8;
  const lim = Math.max(2.5, ...points.map((p) => Math.abs(p)));
  const x = (i: number) => (i / (points.length - 1)) * W;
  const y = (v: number) => H / 2 - (v / lim) * (H / 2 - pad);
  const d = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p).toFixed(1)}`).join(" ");
  const area = `${d} L${W},${H / 2} L0,${H / 2} Z`;
  return (
    <figure>
      <svg viewBox={`-60 0 ${W + 60} ${H + 20}`} className="w-full" role="img" aria-label="The story's mood across the book">
        {marks.map((m, i) => (
          <line key={i} x1={(m / 100) * W} x2={(m / 100) * W} y1={pad} y2={H - pad} stroke="var(--line)" strokeWidth="1" />
        ))}
        <line x1="0" x2={W} y1={H / 2} y2={H / 2} stroke="var(--line-strong)" strokeWidth="1" strokeDasharray="3 4" />
        <path d={area} fill="var(--accent)" opacity="0.18" />
        <path d={d} fill="none" stroke="var(--accent-deep)" strokeWidth="2" strokeLinejoin="round" />
        <text x="-8" y={pad + 10} textAnchor="end" fontSize="12" fill="var(--fg-muted)">Brighter</text>
        <text x="-8" y={H - pad} textAnchor="end" fontSize="12" fill="var(--fg-muted)">Darker</text>
        <text x="0" y={H + 16} fontSize="12" fill="var(--fg-muted)">First page</text>
        <text x={W} y={H + 16} textAnchor="end" fontSize="12" fill="var(--fg-muted)">Last page</text>
      </svg>
      <figcaption className="mt-1 text-xs text-fg-muted">
        Each sentence scored for positive or negative words (VADER), averaged across 100 equal slices of the book and smoothed. Thin lines are chapter breaks.
      </figcaption>
    </figure>
  );
}

type CastNode = { id: string; mentions: number; first_chapter: number | null };
type CastEdge = { a: string; b: string; w: number };

/** Who appears with whom: characters on a circle, sized by mentions, linked when named in the same paragraph. */
export function CastNetwork({ nodes, edges, max = 14 }: { nodes: CastNode[]; edges: CastEdge[]; max?: number }) {
  const shown = nodes.slice(0, max);
  const ids = new Set(shown.map((n) => n.id));
  const inShown = edges.filter((e) => ids.has(e.a) && ids.has(e.b));
  const top = Math.max(1, ...inShown.map((e) => e.w));
  // keep the network readable: only links at least 4% as strong as the strongest, at most 36
  const es = inShown.filter((e) => e.w >= top * 0.04).slice(0, 36);
  const W = 560;
  const H = 440;
  const cx = W / 2;
  const cy = H / 2;
  const R = 160;
  const pos = new Map(
    shown.map((n, i) => {
      const a = -Math.PI / 2 + (i / shown.length) * Math.PI * 2;
      return [n.id, { x: cx + R * Math.cos(a), y: cy + R * Math.sin(a), a }];
    }),
  );
  const maxM = Math.sqrt(shown[0]?.mentions ?? 1);
  const maxW = Math.max(1, ...es.map((e) => e.w));
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto w-full max-w-xl" role="img" aria-label="Character network">
        {es.map((e) => {
          const p = pos.get(e.a)!;
          const q = pos.get(e.b)!;
          return (
            <line
              key={`${e.a}-${e.b}`}
              x1={p.x} y1={p.y} x2={q.x} y2={q.y}
              stroke="var(--line-strong)"
              strokeOpacity={0.25 + 0.6 * (e.w / maxW)}
              strokeWidth={0.75 + 5 * (e.w / maxW)}
              strokeLinecap="round"
            >
              <title>{`${e.a} and ${e.b}: named together in ${e.w} paragraphs`}</title>
            </line>
          );
        })}
        {shown.map((n) => {
          const p = pos.get(n.id)!;
          const r = 5 + 16 * (Math.sqrt(n.mentions) / maxM);
          const right = Math.cos(p.a) >= -0.01;
          const lx = p.x + Math.cos(p.a) * (r + 6);
          const ly = p.y + Math.sin(p.a) * (r + 6);
          return (
            <g key={n.id}>
              <title>{`${n.id}: named ${n.mentions} times, first in chapter ${n.first_chapter}`}</title>
              <circle cx={p.x} cy={p.y} r={r} fill="var(--accent)" stroke="var(--surface)" strokeWidth="2" />
              <text
                x={lx}
                y={ly + 4}
                textAnchor={Math.abs(Math.cos(p.a)) < 0.2 ? "middle" : right ? "start" : "end"}
                dy={Math.abs(Math.cos(p.a)) < 0.2 ? (Math.sin(p.a) < 0 ? -6 : 10) : 0}
                fontSize="13"
                fill="var(--fg)"
              >
                {n.id}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="text-xs text-fg-muted">
        Circle size: how often each character is named. Line weight: how many paragraphs name both. Hover for counts.
      </figcaption>
    </figure>
  );
}

/** Where this book's sentences and words sit among well-known public domain books. */
export function DifficultyDots({
  rows,
}: {
  rows: { label: string; grade: number; wps: number; me?: boolean; href?: string }[];
}) {
  const sorted = [...rows].sort((a, b) => a.grade - b.grade);
  const lo = 3;
  const hi = 12;
  const W = 600;
  const L = 170;
  const rowH = 24;
  const H = sorted.length * rowH + 28;
  const x = (g: number) => L + ((Math.min(hi, Math.max(lo, g)) - lo) / (hi - lo)) * (W - L - 44);
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-xl" role="img" aria-label="Reading grade compared with other books">
        {[4, 6, 8, 10, 12].map((g) => (
          <g key={g}>
            <line x1={x(g)} x2={x(g)} y1={4} y2={H - 22} stroke="var(--line)" />
            <text x={x(g)} y={H - 6} textAnchor="middle" fontSize="12" fill="var(--fg-muted)">Grade {g}</text>
          </g>
        ))}
        {sorted.map((r, i) => {
          const cy = 14 + i * rowH;
          return (
            <g key={r.label}>
              <title>{`${r.label}: grade ${r.grade.toFixed(1)}, ${r.wps.toFixed(1)} words per sentence`}</title>
              <rect x={0} y={cy - rowH / 2} width={W} height={rowH} fill="transparent" />
              <text x={L - 12} y={cy + 4} textAnchor="end" fontSize="13" fill={r.me ? "var(--fg)" : "var(--fg-muted)"} fontWeight={r.me ? 700 : 400}>
                {r.label}
              </text>
              <line x1={L} x2={x(r.grade)} y1={cy} y2={cy} stroke={r.me ? "var(--accent-deep)" : "var(--line)"} strokeWidth={r.me ? 2 : 1} />
              <circle cx={x(r.grade)} cy={cy} r={r.me ? 7 : 5} fill={r.me ? "var(--accent)" : "var(--line-strong)"} stroke="var(--surface)" strokeWidth="2" />
            </g>
          );
        })}
      </svg>
      <figcaption className="text-xs text-fg-muted">
        Flesch–Kincaid grade, from sentence length and syllables per word. It measures how the prose reads, not how deep the ideas go.
      </figcaption>
    </figure>
  );
}
