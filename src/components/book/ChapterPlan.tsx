"use client";

import { useState } from "react";

type Chapter = { n: number; label: string; title: string | null; words: number; aloud_min: number; silent_min: number };

function fmtMin(m: number) {
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = Math.round((m - h * 60) / 5) * 5;
  return r ? `${h} h ${r} min` : `${h} h`;
}

/** Chapter lengths as bars, grouped into meetings at the chapter breaks that give each meeting an even share. */
export function ChapterPlan({
  chapters,
  splits,
  initial = 3,
}: {
  chapters: Chapter[];
  splits: Record<string, number[]>;
  initial?: number;
}) {
  const options = Object.keys(splits).map(Number).sort((a, b) => a - b);
  const [m, setM] = useState(options.includes(initial) ? initial : options[0]);
  const cuts = splits[String(m)] ?? [];
  const groups: Chapter[][] = [];
  let start = 0;
  for (const c of [...cuts, chapters.length - 1]) {
    groups.push(chapters.slice(start, c + 1));
    start = c + 1;
  }
  const meetingOf = (i: number) => cuts.filter((c) => i > c).length;
  const max = Math.max(...chapters.map((c) => c.words));
  const W = 720;
  const H = 150;
  const gap = 2;
  const bw = (W - gap * (chapters.length - 1)) / chapters.length;
  const sw = (n: number) => (n === 1 ? "chapter" : "chapters");

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <span id="meetings-label" className="text-sm font-semibold">Meetings</span>
        <div className="segmented" role="group" aria-labelledby="meetings-label">
          {options.map((o) => (
            <button key={o} type="button" className="segment" aria-pressed={o === m} onClick={() => setM(o)}>
              {o}
            </button>
          ))}
        </div>
      </div>

      <figure className="mt-5">
        <svg viewBox={`0 0 ${W} ${H + 22}`} className="w-full" role="img" aria-label={`Chapter lengths, ${chapters.length} chapters split into ${m} meetings`}>
          <line x1="0" x2={W} y1={H} y2={H} stroke="var(--line)" strokeWidth="1" />
          {chapters.map((c, i) => {
            const h = Math.max(2, (c.words / max) * (H - 8));
            const x = i * (bw + gap);
            const even = meetingOf(i) % 2 === 0;
            return (
              <g key={c.n}>
                <title>{`${c.label}${c.title ? `: ${c.title}` : ""}. ${c.words.toLocaleString()} words, about ${fmtMin(c.silent_min)} to read, ${fmtMin(c.aloud_min)} aloud`}</title>
                <rect x={x} y={0} width={bw} height={H} fill="transparent" />
                <path
                  d={`M${x},${H} V${H - h + 3} q0,-3 3,-3 H${x + bw - 3} q3,0 3,3 V${H} Z`}
                  fill={even ? "var(--accent)" : "var(--line-strong)"}
                />
              </g>
            );
          })}
          {groups.map((g, gi) => {
            const first = chapters.indexOf(g[0]);
            const last = chapters.indexOf(g[g.length - 1]);
            const x1 = first * (bw + gap);
            const x2 = last * (bw + gap) + bw;
            return (
              <text key={gi} x={(x1 + x2) / 2} y={H + 16} textAnchor="middle" fontSize="12" fill="var(--fg-muted)">
                {gi + 1}
              </text>
            );
          })}
        </svg>
        <figcaption className="mt-1 text-xs text-fg-muted">
          One bar per chapter, height by word count. Numbers mark meetings. Hover a bar for its title and reading time.
        </figcaption>
      </figure>

      <ol className="mt-5 divide-y divide-line border-y border-line">
        {groups.map((g, gi) => {
          const words = g.reduce((s, c) => s + c.words, 0);
          const silent = g.reduce((s, c) => s + c.silent_min, 0);
          const aloud = g.reduce((s, c) => s + c.aloud_min, 0);
          const range = g.length === 1 ? `Chapter ${g[0].n}` : `Chapters ${g[0].n}–${g[g.length - 1].n}`;
          return (
            <li key={gi} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-3">
              <span>
                <span className="font-semibold">Meeting {gi + 1}:</span> {range}{" "}
                <span className="text-fg-muted">({g.length} {sw(g.length)})</span>
              </span>
              <span className="text-sm text-fg-muted">
                {words.toLocaleString()} words · {fmtMin(silent)} to read · {fmtMin(aloud)} aloud
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
