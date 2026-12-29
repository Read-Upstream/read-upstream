// Fails if code under src/ steps outside the design system:
//  - raw colours (#hex, rgb(), hsl()) anywhere but the token files
//  - retired colour classes (bg-ink, text-muted, border-rule ...) or Tailwind's default palette
//  - default type sizes (text-2xl ...) instead of the type tokens
//  - a page box with its own width (mx-auto max-w-3xl px-4) instead of the shared `page` width
//  - hyphen or disc bullets instead of `list-fish`
//  - one-off versions of the shared patterns on /design-system#standards: a text size on a <Cover>, a
//    hand-made small ghost button, a clickable or choosable card built by hand, a <details> that isn't a
//    .disclosure, and force-dynamic on a page that every visitor sees the same way
//  - a page title drawn by hand (<h1>) instead of <PageTitle>, or an eyebrow right above a page title
//  - a retired type size (text-display, text-lg) or a one-off text-[…] size: seven type styles, no more
//  - a divider line (border-t/b/y, divide-y, <hr>) between rows or in-page blocks: use spacing instead.
//    Section edges stay (the header's bottom, a full-width band's edges, a panel's or table head's rule):
//    mark those with a `section-edge` comment
//  - a text field that saves on blur or as you type ("permanent edit mode"): Saved, then edit (Jordan, 11 Dec)
//  - a placeholder that could pass for a real answer, or a field prefilled with one (/design-system#placeholders)
//  - an uppercase label: labels are plain semibold; `eyebrow` is only the short kicker over a card or section heading
//  - a hyphen, dash or bar between facts on one line: the middle dot (" · ") separates them
//  - a word the glossary (src/design/glossary.json) says not to use, in user-facing text ("online": say Virtual)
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
  [/<Cover\b[^>]*className="[^"]*\btext-(?:\[|xs|sm)/, "a <Cover> is sized by width only: its words scale with it, so drop the text size"],
  [/btn-secondary min-h-10|btn-secondary[^"]*\bpx-3 text-sm/, "small ghost button: use `btn-secondary btn-sm`"],
  [/className="btn [^"]*border-on-band/, "ghost button on a band: `btn-secondary` already outlines in the band's colour"],
  [/className=["{`][^"]*(?:\bbg-band\b[^"]*\btext-on-band\b|\btext-on-band\b[^"]*\bbg-band\b)/, "dark section: use `band` (it also turns ghost buttons inside it the band's colour)"],
  [/className="label">Town\b|<Fact label="Town"/, "say City, not Town (Jordan, 10 Dec)"],
  [/\bmax-w-3xl\b/, "reading width: use `max-w-reading` (the same 48rem, from the layout token)"],
  [/className="card\b[^"]*hover:border/, "clickable card: use `card-link`"],
  [/className="card\b[^"]*has-\[:checked\]:ring/, "card you choose: use `option-card`"],
  [/^\s*<details(?![^>]*\bdisclosure\b)/, "show-more: use <details className=\"disclosure\"> with the label in <summary>"],
  [/(?:^|[\s"'`:])text-(?:display|lg)\b/, "retired type size: seven type styles only (Jordan, 11 Dec). Use text-title for display, and text-base (body) or text-subheading (serif lines) for lg"],
  [/(?:^|[\s"'`:])text-\[\d[\d.]*(?:rem|em|px)\]/, "one-off type size: use one of the seven type tokens (/design-system#type)"],
  [/(?:^|[\s"'`:@])(?:border-[tbyx]|divide-[xy])(?![\w-])|<hr\b/, "divider line: no dividers between rows or in-page blocks (Jordan, 11 Dec). Give them room with spacing (mt-*, py-*, space-y-*). A section edge (header, full-width band, panel or table head) is fine: mark it /* section-edge */"],
  [/onBlur=\{[^}]*\b(?:flush|persist|save\w*)\(|\bsaves? as (?:you|they) type\b/i, "permanent edit mode: a saved field must read as text with an Edit button, and open fields save only from Save (SavedFacts + EditActions, /design-system#saved-then-edit). Jordan has asked for this repeatedly (11 Dec)"],
  [/className=\{?["'`][^"'`]*\buppercase\b|<(?:dt|th|h[2-6])\b[^>]*className="eyebrow\b/, "uppercase label: label a value, a group or a block in plain `font-semibold` (`text-sm font-semibold` in dense panels). `eyebrow` is only the short kicker over a card or a section heading (fewer text styles, Jordan, 12 Dec)"],
  [/\{["'`] [-–—|] ["'`]\}/, "separator: put a middle dot between facts on one line (\" · \"), never a hyphen, dash or bar (Jordan, 12 Dec)"],
  [/<h1\b/, "page title: use <PageTitle> from @/components/PageTitle, so the gap to the first row of controls is the same on every page (Jordan, 11 Dec)"],
];
/** Files allowed to draw an <h1> themselves: the component, and share images (not pages). */
const H1_OK = (f) => f === "src/components/PageTitle.tsx" || /opengraph-image\.tsx$|\/og\.tsx$/.test(f);

/** Pages that show each person their own things (or sign them in) and so must render per request. Every other
 *  page is the same for everyone: cache it (`export const revalidate = 60`), never force-dynamic. */
const PER_PERSON_PAGES = new Set([
  "src/app/(account)/me/page.tsx",
  "src/app/(account)/organizer/page.tsx",
  "src/app/(account)/me/clubs/page.tsx",
  "src/app/(account)/me/events/page.tsx",
  "src/app/(account)/me/settings/page.tsx",
  "src/app/(account)/me/reviews/page.tsx",
  "src/app/(account)/me/read-alouds/page.tsx",
  "src/app/c/[slug]/past/page.tsx", // your own past meetings in a club
  "src/app/signin/page.tsx",
  "src/app/start/page.tsx", // signed out, it asks for the account the club goes on
  "src/app/signup/page.tsx",
  "src/app/reset/page.tsx",
  "src/app/books/choose/[id]/page.tsx", // which book you voted for
  "src/app/c/[slug]/join/page.tsx",
  "src/app/c/[slug]/dashboard/page.tsx",
  "src/app/oauth/authorize/page.tsx",
  "src/app/developers/apps/page.tsx",
  "src/app/c/[slug]/page.tsx", // the member area under the public club page
  "src/app/c/[slug]/m/[number]/page.tsx", // your RSVP and review
  "src/app/c/[slug]/m/[number]/cancel/page.tsx", // organizers only, with their own email
  "src/app/c/[slug]/organize/page.tsx",
  "src/app/c/[slug]/email/page.tsx",
  "src/app/c/[slug]/pick/page.tsx", // your vote, and your turn to propose
  "src/app/read-a-thons/e/[slug]/page.tsx", // the organizer bar for whoever holds the link
  "src/app/read-a-thons/e/[slug]/organize/page.tsx",
]);
/** Lines the <details> rule leaves alone, with why. */
const DETAILS_OK = new Set([
  "src/app/c/[slug]/organize/OrganizerClient.tsx", // tag groups inside a fieldset: a checklist accordion, not show-more
  "src/app/developers/apps/AppForms.tsx", // becomes the Saved, then Edit pattern
]);

/** A placeholder is an example ("e.g. …"), says what to type, or shows the usual value a blank field falls back to. */
const PLACEHOLDER_OK = /^(?:e\.g\.(?:\s|\\n)|Usual: |Search |Start typing|Title or author|Add your own|First name|Author \(optional\))/;
function placeholderProblem(line) {
  for (const m of line.matchAll(/placeholder=(?:"([^"]*)"|\{([^}]*)\})/g)) {
    const texts = m[1] !== undefined ? [m[1]] : [...m[2].matchAll(/"([^"]*)"|`([^`$]*)/g)].map((x) => x[1] ?? x[2]);
    const bad = texts.find((t) => t && !PLACEHOLDER_OK.test(t));
    if (bad !== undefined) return `placeholder "${bad}" could pass for a real answer: start an example with "e.g. "`;
  }
  if (/defaultValue=\{[^}]*\?\?\s*["`'][^"`']/.test(line)) return "field prefilled with a made-up answer: leave it empty and put an \"e.g.\" example in the placeholder";
  return null;
}

/** The glossary's checked words, looked for only in what people read: string literals, JSX text and lines of plain
 *  prose inside JSX. Code names (`c.online`, `children`) and comments are left alone. */
const GLOSSARY = JSON.parse(readFileSync("src/design/glossary.json", "utf8"))
  .terms.filter((t) => t.lint)
  .map((t) => ({ re: new RegExp(t.lint, "i"), why: `say "${t.use}", not "${t.not.join('" or "')}" (${t.ruling}; /design-system#words)` }));
const CODE_LINE = /^(?:import|export|const|let|var|return|if|else|function|type|interface|case|for|while|await|async|throw|[}\])]|\.|&&|\|\||\?|:)/;
function readableText(line, tsx) {
  const code = line.replace(/\/\*.*?\*\//g, "").replace(/(^|[^:"'`\\])\/\/.*$/, "$1");
  if (/^\s*(?:\*|\/\*|\/\/)/.test(code)) return "";
  const parts = [];
  for (const m of code.matchAll(/"((?:[^"\\]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)) parts.push((m[1] ?? m[2]).replace(/\$\{[^}]*\}/g, " "));
  if (tsx) {
    for (const m of code.matchAll(/(?<![=\-])>([^<>{}]+)/g)) if (!/^\s*[:?]/.test(m[1])) parts.push(m[1]);
    const t = code.trim();
    if (/\S+\s+\S+\s+\S+/.test(t) && !CODE_LINE.test(t) && !/[=;(){}<>]/.test(t)) parts.push(t);
  }
  return parts.join(" \u0000 ");
}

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
  const lines = readFileSync(f, "utf8").split("\n");
  lines.forEach((line, i) => {
    if (line.includes("token-exempt")) return;
    // No eyebrow above a page title (Jordan, 11 Dec): say it under the title, in PageTitle's lead or children.
    if (f.endsWith(".tsx") && /className="eyebrow\b/.test(line) && /^\s*<(?:PageTitle|h1)\b/.test(lines[i + 1] ?? "")) {
      console.error(`${f}:${i + 1}: eyebrow above a page title: drop it, or say it under the title (PageTitle lead or children)\n    ${line.trim().slice(0, 140)}`);
      bad++;
      return;
    }
    if (/export const dynamic = "force-dynamic"/.test(line) && f.endsWith("/page.tsx") && !PER_PERSON_PAGES.has(f)) {
      console.error(`${f}:${i + 1}: a page everyone sees the same way is cached: use \`export const revalidate = 60\`, not force-dynamic\n    ${line.trim()}`);
      bad++;
      return;
    }
    if (/\.tsx?$/.test(f)) {
      const text = readableText(line, f.endsWith(".tsx"));
      const term = GLOSSARY.find((g) => g.re.test(text));
      if (term) {
        console.error(`${f}:${i + 1}: ${term.why}\n    ${line.trim().slice(0, 140)}`);
        bad++;
        return;
      }
    }
    if (f.endsWith(".tsx")) {
      const why = placeholderProblem(line);
      if (why) {
        console.error(`${f}:${i + 1}: ${why} (/design-system#placeholders)\n    ${line.trim().slice(0, 140)}`);
        bad++;
        return;
      }
    }
    for (const [re, why] of checks) {
      if (re.source.includes("<details") && DETAILS_OK.has(f)) continue;
      if (re.source.includes("<h1") && (H1_OK(f) || !f.endsWith(".tsx"))) continue;
      if (re.source.includes("divide-") && line.includes("section-edge")) continue;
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
