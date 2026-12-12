// Every Share button sends the link and nothing else (Jordan, 12 Dec: "I just want the link"). The link's preview
// carries the title, picture and one short line, so it must stay short too. Run by `npm run lint`.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const problems = [];
const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(ts|tsx)$/.test(name)) files.push(p);
  }
})(join(root, "src"));

// Clipboard writes that are not a shared link, each with why. Anything else may copy only `url`.
const COPIES_NOT_LINKS = {
  "src/components/ShareReview.tsx": "copies someone's own review to paste into Goodreads or a store",
  "src/app/c/[slug]/organize/OrganizerClient.tsx": "copies the sign-up list's email addresses for the organizer",
};

for (const file of files) {
  const rel = relative(root, file);
  const src = readFileSync(file, "utf8");
  const line = (i) => src.slice(0, i).split("\n").length;

  // navigator.share(...) must be called with exactly { url }.
  for (const m of src.matchAll(/\bnavigator\.share\s*\(/g)) {
    const arg = src.slice(m.index + m[0].length).match(/^\s*([^)]*)\)/)?.[1]?.trim();
    if (arg !== "{ url }") problems.push(`${rel}:${line(m.index)} navigator.share(${arg ?? "…"}): share only { url }`);
  }
  // Any other share-sheet call (a helper, a stored function) hides what it sends.
  for (const m of src.matchAll(/\.share\s*\(/g)) {
    if (src.slice(Math.max(0, m.index - 9), m.index) === "navigator") continue;
    problems.push(`${rel}:${line(m.index)} share sheet called other than as navigator.share({ url })`);
  }
  // Clipboard copies only the link, outside the listed exceptions.
  if (!COPIES_NOT_LINKS[rel]) {
    for (const m of src.matchAll(/clipboard\??\.writeText\s*\(\s*([^)]*)\)/g)) {
      if (m[1].trim() !== "url") problems.push(`${rel}:${line(m.index)} clipboard.writeText(${m[1].trim()}): copy only the link`);
    }
  }
  // <CopyShare> takes no message: text, copyText or title would come back as words around the link.
  for (const m of src.matchAll(/<CopyShare\b([^>]*?)\/>/gs)) {
    for (const bad of ["text", "copyText", "title"]) {
      if (new RegExp(`\\b${bad}=`).test(m[1])) problems.push(`${rel}:${line(m.index)} <CopyShare ${bad}=…>: share the link only`);
    }
  }
  // A mailto: or sms: link with a prefilled body is a share with words in it.
  for (const m of src.matchAll(/(?:sms:|mailto:)[^`"']*[?&]body=/g)) {
    const near = src.slice(m.index, m.index + 400);
    if (!/body=\$\{encodeURIComponent\((orgUrl|url|inviteUrl)\)\}/.test(near)) problems.push(`${rel}:${line(m.index)} prefilled message body: send the link only`);
  }
}

// The preview line under a shared link's title is one short line, never a page's own paragraph.
const shareLib = readFileSync(join(root, "src/lib/share.ts"), "utf8");
if (!/const card = preview \?\? description/.test(shareLib) || (shareLib.match(/description: card/g) ?? []).length < 2)
  problems.push("src/lib/share.ts: the link preview (openGraph and twitter) must use `preview` when a page gives one");
const clubPage = readFileSync(join(root, "src/app/c/[slug]/page.tsx"), "utf8");
const previewLine = clubPage.match(/preview:\s*`([^`]*)`/)?.[1] ?? "";
if (!previewLine) problems.push("src/app/c/[slug]/page.tsx: a shared club link needs a short `preview`");
if (/about/.test(previewLine) || previewLine.length > 140) problems.push("src/app/c/[slug]/page.tsx: the club's preview is one short line, without its own about text");

if (problems.length) {
  console.error(`check_share_link_only: FAIL\n  ${problems.join("\n  ")}`);
  process.exit(1);
}
console.log(`check_share_link_only: ok (${files.length} files)`);
