// Quotes that aren't showing stay out of the tab order and the screen reader (issue #279).
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const src = readFileSync(join(root, "src/components/QuoteCarousel.tsx"), "utf8");
const figure = src.match(/<figure\b[\s\S]*?>/)?.[0] ?? "";
if (!/\baria-hidden=\{n !== i\}/.test(figure) || !/\binert=\{n !== i\}/.test(figure)) {
  console.error("check_quote_carousel: FAIL\n  hidden slides must be aria-hidden and inert");
  process.exit(1);
}
console.log("check_quote_carousel: ok");
