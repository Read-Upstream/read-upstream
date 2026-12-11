// Fails if a young children's book (picture book, early reader) could be suggested to a grown-ups' club.
// Guards the Dad Book Club bug (10 Dec 2026): "Where the Wild Things Are" in a dads' club's switch-up picks,
// because the old kids test only looked at which lists a book is on. See src/lib/age-fit.ts.
import { readFileSync } from "node:fs";
import { isForYoungChildren } from "../src/lib/age-fit.ts";

const read = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), "utf8"));
const { books } = read("src/data/books.json");
const tags = read("src/data/book-tags.json");
const young = (b) => isForYoungChildren({ k: b.k, l: b.l, tags: tags[String(b.id)] ?? [] });
const byTitle = new Map(books.map((b) => [b.t, b]));
const errors = [];

// Famous picture books and early readers, several on all-ages lists too: none may reach a grown-ups' club.
const KIDS = [
  "Where the Wild Things Are", "The Very Hungry Caterpillar", "Goodnight Moon", "The Cat in the Hat",
  "The Gruffalo", "The Tale of Peter Rabbit", "Love You Forever", "The Poky Little Puppy", "Green Eggs and Ham",
  "The Snowy Day", "Make Way for Ducklings", "Charlotte’s Web",
];
// Grown-up books that must stay in grown-ups' picks, including ones that are also on kids' lists.
const GROWN = ["1984", "The Stranger", "Lord of the Flies", "Crime and Punishment", "Men Without Work", "Shop Class as Soulcraft"];

for (const t of KIDS) {
  const b = byTitle.get(t);
  if (!b) errors.push(`check list out of date: "${t}" is not in the catalog`);
  else if (!young(b)) errors.push(`"${t}" is not marked as a young children's book`);
}
for (const t of GROWN) {
  const b = byTitle.get(t);
  if (!b) errors.push(`check list out of date: "${t}" is not in the catalog`);
  else if (young(b)) errors.push(`"${t}" is marked as a young children's book`);
}
// Every Caldecott winner and every book tagged picture book or early reader.
for (const b of books) {
  const tg = tags[String(b.id)] ?? [];
  if ((b.l.includes("caldecott") || tg.includes("picture-books") || tg.includes("early-readers")) && !young(b))
    errors.push(`"${b.t}" (id ${b.id}) is a picture book or early reader but is not marked as one`);
}
// The switch-up picks must use the test, and keep their last-line filter.
const sw = readFileSync(new URL("../src/lib/switchups.ts", import.meta.url), "utf8");
if (!/isForYoungChildren/.test(sw) || !/if \(!kidsClub\) return dealt\.filter\(\(p\) => !youngKids/.test(sw))
  errors.push("src/lib/switchups.ts no longer filters young children's books out of grown-ups' picks");

if (errors.length) {
  console.error("check_age_fit: kids' books could reach grown-ups' clubs:\n  " + errors.join("\n  "));
  process.exit(1);
}
console.log(`check_age_fit: ok (${books.filter(young).length} young children's books kept out of grown-ups' picks)`);
