// The read-aloud log (src/lib/read-aloud-rules.ts): what an entry may hold, which days, the year's totals, the file.
import { checkEntry, hoursOf, isAppKey, minutesText, readAloudCsv, yearTotals } from "../src/lib/read-aloud-rules.ts";
const fail = (m, x) => { console.error("check_read_alouds: FAIL", m, JSON.stringify(x)); process.exit(1); };
const eq = (got, want, m) => { if (JSON.stringify(got) !== JSON.stringify(want)) fail(m, { got, want }); };
const today = "2026-12-29";
const good = { date: "2026-12-29", minutes: 60, book: { title: "The Hobbit", author: "J.R.R. Tolkien" } };
const app = (x) => checkEntry(x, today, "app");
const ok = (x, m) => { const r = app(x); if (!r.ok) fail(m, r); return r.entry; };
const no = (x, field, m) => { const r = app(x); if (r.ok || r.field !== field) fail(m, r); };

eq(ok(good, "a plain entry"), { date: "2026-12-29", minutes: 60, title: "The Hobbit", author: "J.R.R. Tolkien" }, "a plain entry's values");
eq(ok({ date: today, book: { title: "  The   Hobbit " } }, "no minutes, no author"), { date: today, minutes: null, title: "The Hobbit", author: null }, "tidied");

// Nothing about who listened, at either level, whatever its value.
for (const extra of [{ kid: "Sam" }, { listeners: 2 }, { ages: [4] }, { note: null }, { app: "x" }, { slug: "x" }]) {
  no({ ...good, ...extra }, "fields", `extra field ${Object.keys(extra)}`);
  no({ ...good, book: { ...good.book, ...extra } }, "fields", `extra book field ${Object.keys(extra)}`);
}
for (const x of [null, undefined, "x", 3, [], [good]]) no(x, "fields", "not an object");
for (const b of [undefined, null, "The Hobbit", [], {}, { title: "" }, { title: 7 }, { title: "x".repeat(301) }, { title: "x", author: 7 }, { title: "x", author: "x".repeat(201) }])
  no({ ...good, book: b }, "book", "a bad book");

for (const n of [1, 1440]) ok({ ...good, minutes: n }, `${n} minutes`);
for (const n of [0, -5, 1441, 1.5, "60", true, {}]) no({ ...good, minutes: n }, "minutes", `minutes ${n}`);

for (const d of ["2026-12-30", "2026-11-29", "2025-12-29"]) ok({ ...good, date: d }, `date ${d}`);
for (const d of ["2026-12-31", "2025-12-28", "2026-02-30", "2026-1-5", "", null, 20261229, "2026-12-29T07:00:00Z"]) no({ ...good, date: d }, "date", `date ${d}`);
if (checkEntry({ ...good, date: "2027-02-28" }, "2028-02-29", "app").ok) fail("more than a year before 29 February", {});
if (!checkEntry({ ...good, date: "2027-03-01" }, "2028-02-29", "app").ok) fail("a year before 29 February", {});
// A member can write down, or correct, older reading.
if (!checkEntry({ ...good, date: "2019-05-01" }, today, "member").ok) fail("a member's older entry", {});
if (checkEntry({ ...good, date: "2026-12-31" }, today, "member").ok) fail("a member's entry two days ahead", {});

for (const k of ["routine-42.2026-12-30", "a", "A:b_c", "x".repeat(100)]) if (!isAppKey(k)) fail("a good key", k);
for (const k of ["", ".", "..", "-a", "a b", "a/b", "é", "x".repeat(101)]) if (isAppKey(k)) fail("a bad key", k);

const e = (date, minutes, bookKey) => ({ date, minutes, bookKey });
eq(yearTotals([e("2026-12-29", 60, "a"), e("2026-12-29", 30, "b"), e("2026-12-28", null, "a"), e("2025-12-31", 90, "c")], "2026"), { days: 2, minutes: 90, books: 2, untimed: 1 }, "totals");
eq([hoursOf(0), hoursOf(60), hoursOf(90), hoursOf(100)], ["0", "1", "1.5", "1.7"], "hours");
eq([45, 60, 135].map(minutesText), ["45 min", "1 hour", "2 hours 15 min"], "minutes in words");

eq(
  readAloudCsv([{ date: today, minutes: null, title: 'Say "hi", Sam', author: null, app: null }, { date: today, minutes: 5, title: "=1+1", author: "A", app: "Test App" }]),
  `\uFEFFDate,Minutes,Title,Author,Added by\r\n${today},,"Say ""hi"", Sam",,You\r\n${today},5,'=1+1,A,Test App\r\n`,
  "the file",
);
console.log("check_read_alouds: ok");
