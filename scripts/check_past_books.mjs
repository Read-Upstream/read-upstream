// Past books go in by month among a club's meetings, and every meeting is numbered again in date order
// (Jordan, 11 Dec: "just ask for the month and year"). See src/lib/past-books-plan.ts.
import { planPastBooks } from "../src/lib/past-books-plan.ts";
const fail = (msg, r) => { console.error("check_past_books: FAIL", msg, JSON.stringify(r)); process.exit(1); };
const today = "2026-12-11";

// A new club with no meetings: numbered from 1, oldest first, two books in one month get different days.
let r = planPastBooks([], [{ month: 6, year: 2018 }, { month: 6, year: 2018 }, { month: 3, year: 2018 }], today);
if (!r.ok || r.dates.join() !== "2018-06-01,2018-06-02,2018-03-01" || r.numbers.join() !== "2,3,1") fail("new club", r);

// A club already meeting here (No. 1 Nov 2026, No. 2 Dec 2026): older books come first, the rest move up.
const ms = [{ number: 1, date: "2026-11-05" }, { number: 2, date: "2026-12-20" }];
r = planPastBooks(ms, [{ month: 9, year: 2026 }, { month: 10, year: 2026 }], today);
if (!r.ok || r.numbers.join() !== "1,2" || JSON.stringify(r.move) !== '[{"from":1,"to":3},{"from":2,"to":4}]') fail("existing club", r);

// A club that numbered from 40 here: books just before are 39, 38.
r = planPastBooks([{ number: 40, date: "2026-11-05" }], [{ month: 9, year: 2026 }, { month: 10, year: 2026 }], today);
if (!r.ok || r.numbers.join() !== "38,39" || r.move.length) fail("keeps count", r);

// A book read between two meetings here slots in and later ones move.
r = planPastBooks(ms, [{ month: 11, year: 2026 }], today);
if (!r.ok || r.dates[0] !== "2026-11-01" || r.numbers[0] !== 1 || r.move.length !== 2) fail("between", r);

// Avoids a day a meeting already has.
r = planPastBooks([{ number: 1, date: "2026-11-01" }], [{ month: 11, year: 2026 }], today);
if (!r.ok || r.dates[0] !== "2026-11-02" || r.numbers[0] !== 2) fail("taken day", r);

// This month is fine before today; next month is not; no month is not.
r = planPastBooks([], [{ month: 12, year: 2026 }], today);
if (!r.ok || r.dates[0] !== "2026-12-01") fail("this month", r);
if (planPastBooks([], [{ month: 1, year: 2027 }], today).ok) fail("future month");
if (planPastBooks([], [{ month: 0, year: 2020 }], today).ok) fail("no month");
console.log("check_past_books: ok");
