// Fails if code under src/ steps outside the design system:
//  - raw colours (#hex, rgb(), hsl()) anywhere but the token files
//  - retired colour classes (bg-ink, text-muted, border-rule ...) or Tailwind's default palette
//  - default type sizes (text-2xl ...) instead of the type tokens
//  - a page box with its own width (mx-auto max-w-3xl px-4) instead of the shared `page` width
//  - hyphen or disc bullets instead of `list-fish`
// Exempt a line with a `token-exempt` comment that says why.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const ALLOW = new Set(["src/design/tokens.json", "src/app/tokens.css", "src/design/brand.ts"]);
const SKIP_DIRS = /^src\/data\//; // book and list data, not styling

const checks = [
  [/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b(?![\w-])/, "raw hex colour: use a token (text-fg, var(--accent)) or BRAND from @/design/brand"],
  [/\b(?:rgba?|hsla?)\(\s*\d/, "raw rgb/hsl colour: use a token"],
  [/\b(?:bg|text|border|ring|outline|fill|stroke|accent|divide|decoration|from|to|via)-(?:ink|paper|salmon|salmon-deep|stream|muted|card|rule)\b/, "retired colour class: see the token map on /design-system"],
  [/\b(?:bg|text|border|ring|outline|fill|stroke|divide|decoration)-(?:white|black|(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3})\b/, "Tailwind palette colour: use a semantic token"],
  [/\b(?:bg|text|border)-\[#/, "arbitrary colour: use a token"],
  [/(?:^|[\s"'`:])text-(?:xl|[2-9]xl)\b/, "default type size: use text-display/title/headline/heading/subheading"],
  [/\blist-disc\b|className="(?=[^"]*\bh-0\.5\b)(?=[^"]*\bw-[23]\b)(?=[^"]*\bbg-accent\b)/, "hyphen or disc bullet: bulleted lists use `list-fish` (the salmon fish bullet)"],
  [/className="(?=[^"]*\bmx-auto\b)(?=[^"]*\bmax-w-(?:md|lg|xl|[2-7]xl)\b)(?=[^"]*\bpx-\d)/, "page with its own width: every page's outer box is `page` (same body width site-wide); use page-form or page-reading for narrow content"],
];

const files = [];
(function walk(d) {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(tsx?|css|json)$/.test(f)) files.push(p);
  }
})("src");

let bad = 0;
for (const f of files) {
  if (ALLOW.has(f) || SKIP_DIRS.test(f) || f.endsWith(".json")) continue;
  readFileSync(f, "utf8").split("\n").forEach((line, i) => {
    if (line.includes("token-exempt")) return;
    for (const [re, why] of checks) {
      if (re.test(line)) {
        console.error(`${f}:${i + 1}: ${why}\n    ${line.trim().slice(0, 140)}`);
        bad++;
        break;
      }
    }
  });
}
if (bad) {
  console.error(`\n${bad} design-token problem(s). See /design-system and src/design/tokens.json.`);
  process.exit(1);
}
console.log("design tokens: ok");
