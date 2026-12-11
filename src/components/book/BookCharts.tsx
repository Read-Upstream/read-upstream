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
export function MoodArc({ points, marks, byPage = false }: { points: number[]; marks: number[]; byPage?: boolean }) {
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
        {byPage
          ? "Each page scored for positive or negative words (VADER), averaged across 100 equal slices of the book and smoothed."
          : "Each sentence scored for positive or negative words (VADER), averaged across 100 equal slices of the book and smoothed. Thin lines are chapter breaks."}
      </figcaption>
    </figure>
  );
}

type CastNode = { id: string; mentions: number; first_chapter: number | null };
type CastEdge = { a: string; b: string; w: number };

/** Who appears with whom: characters on a circle, sized by mentions, linked when named in the same paragraph. */
export function CastNetwork({ nodes, edges, max = 14, unit = "paragraphs" }: { nodes: CastNode[]; edges: CastEdge[]; max?: number; unit?: string }) {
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
        Circle size: how often each character is named. Line weight: how many {unit} name both. Hover for counts.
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

/** P2: how many list books were published in each decade since 1800 (one bar for everything older), this book's bar highlighted. */
export function YearStrip({ years, mine, story }: { years: number[]; mine: number; story?: [number | null, number | null] }) {
  const START = 1800;
  const END = 2030;
  const bins: number[] = new Array((END - START) / 10 + 1).fill(0); // [0] = before 1800
  for (const y of years) bins[y < START ? 0 : Math.min(bins.length - 1, Math.floor((y - START) / 10) + 1)]++;
  const myBin = mine < START ? 0 : Math.floor((mine - START) / 10) + 1;
  const W = 640;
  const H = 110;
  const L = 44; // the "before 1800" bar sits left of the axis
  const bw = (W - L) / (bins.length - 1);
  const max = Math.max(...bins);
  const x = (y: number) => L + ((Math.max(START, Math.min(END, y)) - START) / 10) * bw;
  const h = (n: number) => (n ? Math.max(2, (n / max) * (H - 24)) : 0);
  const bar = (bx: number, n: number, me: boolean, key: string, label: string) => {
    const hh = h(n);
    return (
      <g key={key}>
        <title>{label}</title>
        {hh > 0 && <path d={`M${bx + 1},${H} V${H - hh + 3} q0,-3 3,-3 H${bx + bw - 4} q3,0 3,3 V${H} Z`} fill={me ? "var(--accent)" : "var(--line)"} />}
      </g>
    );
  };
  // The year over this book's bar, centred on the bar, but kept inside the chart at either end
  // (a 2020s book's year used to run off the right edge).
  const mineLabel = mine < 0 ? `${-mine} BC` : String(mine);
  const half = mineLabel.length * 3.6; // about half the label's width at 12px bold
  const cx = myBin === 0 ? bw / 2 : L + (myBin - 1) * bw + bw / 2;
  const [labelX, labelAnchor]: [number, "start" | "middle" | "end"] = cx + half > W ? [W, "end"] : cx - half < 0 ? [0, "start"] : [cx, "middle"];
  const [s0, s1] = story ?? [null, null];
  const showStory = s0 !== null && s0 >= START - 50;
  return (
    <figure>
      <svg viewBox={`0 -26 ${W} ${H + 48}`} className="w-full max-w-2xl" role="img" aria-label={`Books on the lists by decade published. This one: ${mine}.`}>
        {bar(0, bins[0], myBin === 0, "old", `${bins[0]} books from before 1800`)}
        {bins.slice(1).map((n, i) => bar(L + i * bw, n, myBin === i + 1, String(i), `${n} books from the ${START + i * 10}s`))}
        {showStory && (
          <g>
            <rect x={x(s0!)} y={-14} width={Math.max(3, x(s1 ?? s0!) - x(s0!))} height={6} rx={3} fill="var(--fg)" />
            <text x={x(s0!)} y={-18} fontSize="11" fill="var(--fg)">Story set {s1 && s1 !== s0 ? `${s0}–${s1}` : s0}</text>
          </g>
        )}
        <line x1={0} x2={W} y1={H} y2={H} stroke="var(--line-strong)" />
        <text x={bw / 2} y={H + 16} textAnchor="middle" fontSize="11" fill="var(--fg-muted)">Older</text>
        {[1800, 1850, 1900, 1950, 2000].map((y) => (
          <text key={y} x={x(y) + bw / 2} y={H + 16} textAnchor="middle" fontSize="11" fill="var(--fg-muted)">{y}</text>
        ))}
        <text x={labelX} y={H - h(bins[myBin]) - 6} textAnchor={labelAnchor} fontSize="12" fontWeight={700} fill="var(--fg)">{mineLabel}</text>
      </svg>
      <figcaption className="text-xs text-fg-muted">Each bar: books on our lists published in that decade. Highlighted: this book.</figcaption>
    </figure>
  );
}

/** P7: share of sentences by length band, this book (solid) against a comparison book (outline). */
export function SentenceBands({ mine, other, otherLabel }: { mine: number[]; other: number[]; otherLabel: string }) {
  const bands = ["1–5", "6–10", "11–15", "16–20", "21–25", "26–30", "31–40", "41–50", "51+"];
  const W = 600;
  const H = 150;
  const L = 34;
  const gw = (W - L) / bands.length;
  const max = Math.max(...mine, ...other, 0.01);
  const y = (v: number) => H - (v / max) * (H - 10);
  const bw = Math.min(18, gw / 2 - 4);
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H + 36}`} className="w-full max-w-2xl" role="img" aria-label={`Sentence lengths in this book compared with ${otherLabel}`}>
        {[0.1, 0.2, 0.3].filter((t) => t <= max).map((t) => (
          <g key={t}>
            <line x1={L} x2={W} y1={y(t)} y2={y(t)} stroke="var(--line)" strokeDasharray="2 3" />
            <text x={L - 6} y={y(t) + 4} textAnchor="end" fontSize="10" fill="var(--fg-muted)">{Math.round(t * 100)}%</text>
          </g>
        ))}
        {bands.map((b, i) => {
          const cx = L + i * gw + gw / 2;
          return (
            <g key={b}>
              <title>{`${b} words: ${Math.round(mine[i] * 100)}% of sentences here, ${Math.round(other[i] * 100)}% in ${otherLabel}`}</title>
              <rect x={cx - bw - 2} y={0} width={bw * 2 + 4} height={H} fill="transparent" />
              <path d={`M${cx - bw - 1},${H} V${y(mine[i]) + 3} q0,-3 3,-3 H${cx - 4} q3,0 3,3 V${H} Z`} fill="var(--accent)" />
              <rect x={cx + 2} y={y(other[i])} width={bw - 1} height={Math.max(0, H - y(other[i]))} rx={2} fill="none" stroke="var(--fg-muted)" strokeWidth={1.5} />
              <text x={cx} y={H + 16} textAnchor="middle" fontSize="11" fill="var(--fg-muted)">{b}</text>
            </g>
          );
        })}
        <line x1={L} x2={W} y1={H} y2={H} stroke="var(--line-strong)" />
        <text x={L} y={H + 32} fontSize="11" fill="var(--fg-muted)">Words per sentence →</text>
      </svg>
      <figcaption className="flex flex-wrap gap-4 text-xs text-fg-muted">
        <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-accent align-middle" />This book</span>
        <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm border-[1.5px] border-fg-muted align-middle" />{otherLabel}</span>
      </figcaption>
    </figure>
  );
}

/** P1: where the story happens, on a world map cropped to the places. Land: Natural Earth (public domain). */
export function SettingMap({ places: raw, land }: { places: { name: string; lat: number; lon: number }[]; land: string }) {
  // Places within about two degrees of one already shown share its pin: "Prince Edward Island · Green Gables".
  const places: { name: string; lat: number; lon: number }[] = [];
  for (const p of raw) {
    const near = places.find((q) => Math.hypot(q.lat - p.lat, q.lon - p.lon) < 2);
    if (near) near.name = `${near.name} · ${p.name}`;
    else places.push({ ...p });
  }
  const xs = places.map((p) => p.lon + 180);
  const ys = places.map((p) => 90 - p.lat);
  const span = Math.max(36, (Math.max(...xs) - Math.min(...xs)) * 1.5, (Math.max(...ys) - Math.min(...ys)) * 2.4);
  const w = span;
  const h = span * 0.55;
  const cx = (Math.max(...xs) + Math.min(...xs)) / 2;
  const cy = (Math.max(...ys) + Math.min(...ys)) / 2;
  const x0 = Math.max(0, Math.min(360 - w, cx - w / 2));
  const y0 = Math.max(0, Math.min(180 - h, cy - h / 2));
  const r = w / 110;
  return (
    <figure>
      <svg viewBox={`${x0} ${y0} ${w} ${h}`} className="w-full rounded-md border border-line bg-surface" role="img" aria-label={`Map: ${places.map((p) => p.name).join(", ")}`}>
        <path d={land} fill="var(--line)" stroke="var(--line-strong)" strokeWidth={0.6} vectorEffect="non-scaling-stroke" />
        {places.map((p, i) => (
          <g key={p.name + i}>
            <title>{p.name}</title>
            <circle cx={xs[i]} cy={ys[i]} r={r * 1.5} fill="var(--accent)" stroke="var(--surface)" strokeWidth={2} vectorEffect="non-scaling-stroke" />
            {(() => {
              const fs = r * 2.6;
              const left = xs[i] + p.name.length * fs * 0.55 + r * 2.3 > x0 + w; // would run off the right edge
              return (
                <text x={left ? xs[i] - r * 2.3 : xs[i] + r * 2.3} y={ys[i] + fs * 0.35} textAnchor={left ? "end" : "start"} fontSize={fs}
                  fill="var(--fg)" fontWeight={600} paintOrder="stroke" stroke="var(--surface)" strokeWidth={r * 0.8}>{p.name}</text>
              );
            })()}
          </g>
        ))}
      </svg>
      <figcaption className="mt-1 text-xs text-fg-muted">Places from Wikidata (narrative location). Map: Natural Earth.</figcaption>
    </figure>
  );
}
