// One-shot codemod: rewrites retired colour/size class names to design tokens.
// Safe to re-run (idempotent). Useful after merging older branches:
//   node scripts/tokens-codemod.mjs && npm run lint
import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const files = [];
(function walk(d) {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(tsx?|css)$/.test(f) && !p.endsWith("tokens.css")) files.push(p);
  }
})("src");
const SKIP = /src\/(lib|data|design)\/|design-system/;

const B = `(^|[\\s"'\`{:(])`; // class boundary (variants end in ":")
const E = `(?=[\\s"'\`}/)]|$)`;
const cls = (from, to) => [new RegExp(B + from + E, "gm"), `$1${to}`];

// Order matters: specific patterns first.
const rules = [
  // selected-state pattern (inverts with the theme)
  [/border-ink bg-ink text-paper/g, "border-fg bg-fg text-page"],
  [/(["'`])bg-ink text-paper\1/g, "$1bg-fg text-page$1"],
  [/has-\[:checked\]:bg-ink has-\[:checked\]:text-paper/g, "has-[:checked]:bg-fg has-[:checked]:text-page"],
  cls("hover:bg-ink", "hover:bg-fg"),
  cls("hover:text-paper", "hover:text-page"),
  // colours
  ...["text", "border", "ring", "outline", "accent", "decoration", "divide", "fill", "stroke"].map((p) => cls(`${p}-ink`, `${p}-fg`)),
  cls("bg-ink", "bg-band"),
  cls("text-paper", "text-on-band"),
  cls("bg-paper", "bg-page"),
  cls("bg-card", "bg-surface"),
  cls("text-muted", "text-fg-muted"),
  ...["border", "divide", "bg", "text", "decoration"].map((p) => cls(`${p}-rule`, `${p}-line`)),
  cls("border-stream", "border-line-strong"),
  cls("bg-salmon-deep", "bg-accent-hover"),
  cls("text-salmon-deep", "text-accent-text"),
  cls("bg-salmon", "bg-accent"),
  cls("text-salmon", "text-accent"),
  cls("border-salmon", "border-accent"),
  cls("outline-salmon", "outline-accent"),
  // responsive type pairs collapse into fluid tokens
  [/text-\[2\.6rem\] leading-\[1\.05\] sm:text-6xl/g, "text-display"],
  [/text-3xl leading-tight sm:text-5xl/g, "text-title"],
  [/text-3xl(?: text-(?:paper|on-band))? sm:text-5xl/g, (m) => m.includes("on-band") || m.includes("paper") ? "text-title text-on-band" : "text-title"],
  [/text-4xl(?: leading-tight)? sm:text-5xl/g, "text-title"],
  [/text-3xl(?: leading-tight)? sm:text-4xl/g, "text-headline"],
  [/text-2xl sm:text-3xl/g, "text-headline"],
  [/text-xl sm:text-2xl/g, "text-heading"],
  cls("text-6xl", "text-display"),
  cls("text-5xl", "text-title"),
  cls("text-4xl", "text-headline"),
  cls("text-3xl", "text-headline"),
  cls("text-2xl", "text-heading"),
  cls("text-xl", "text-subheading"),
  // shared component classes
  [/className="(?:text-fg )?font-semibold (?:text-fg )?underline"/g, 'className="link"'],
  [/className="(text-sm|min-h-9|min-h-12|mt-3|mt-2 text-sm|min-h-12 text-sm|min-h-12 px-2 text-sm|min-h-12 px-1 text-sm) font-semibold underline(?: underline-offset-4)?"/g, 'className="link $1"'],
  [/className="(mt-1 |mt-0\.5 )?(?:size-5|h-5 w-5) shrink-0 accent-fg"/g, (m, mt) => `className="check${mt ? " " + mt.trim() : ""}"`],
  [/rounded-sm bg-accent\/30 px-1\.5 py-0\.5 (?:font-sans )?text-xs font-semibold(?: no-underline)?/g, "badge"],
  // radius and shadow
  // bare names only inside a class list (a neighbour class on one side), never a lone string or identifier
  [/(?<=\s)rounded(?=[\s"'`])(?!\s*[=(:,;])|(?<=["'`])rounded(?=\s)/g, "rounded-sm"],
  cls("rounded-\\[2\\.6rem\\]", "rounded-device"),
  cls("rounded-\\[2rem\\]", "rounded-screen"),
  [/(?<=\s)shadow(?=[\s"'`])(?!\s*[=(:,;])|(?<=["'`])shadow(?=\s)/g, "shadow-md"],
  [/shadow-\[0_24px_60px_-20px_rgba\(30,46,58,0\.45\)\]/g, "shadow-lg"],
];

// Every page h1 is text-title.
const h1 = [/(<h1[^>]*className=["'`][^"'`]*?)\btext-headline\b/g, "$1text-title"];

let changed = 0;
for (const f of files) {
  if (f.endsWith("globals.css") || SKIP.test(f)) continue;
  const before = readFileSync(f, "utf8");
  let s = before;
  for (const [re, to] of rules) s = s.replace(re, to);
  s = s.replace(h1[0], h1[1]);
  if (s !== before) { writeFileSync(f, s); changed++; console.log("updated", f); }
}
console.log(`${changed} files updated`);
