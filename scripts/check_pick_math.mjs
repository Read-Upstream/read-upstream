// Book picks by turns: attendance weights, the proposer draw, the tally and the length rule (src/lib/pick-math.ts).
import { attendanceWeights, proposerOrder, nextProposer, tally, lengthCheck } from "../src/lib/pick-math.ts";
const fail = (m, x) => { console.error("check_pick_math: FAIL", m, JSON.stringify(x)); process.exit(1); };
const today = "2026-12-12";
const meetings = Array.from({ length: 10 }, (_, i) => ({ id: "m" + i, date: `2026-${String(i + 2).padStart(2, "0")}-10` }));
const members = [
  { id: "a", name: "Ann", joined_at: "2026-06-01T00:00:00Z" }, // imported history from February
  { id: "b", name: "Bo", joined_at: "2026-01-01T00:00:00Z" },
  { id: "c", name: "Cy", joined_at: "2026-12-01T00:00:00Z" }, // new
];
const att = [];
for (const m of meetings) att.push({ meeting_id: m.id, person_id: "a" });
for (const m of meetings.slice(0, 5)) att.push({ meeting_id: m.id, person_id: "b" });
const w = attendanceWeights(members, meetings, att, today, att.map((a) => ({ ...a })));
const by = Object.fromEntries(w.weights.map((x) => [x.person_id, x]));
if (by.a.weight !== 1 || by.a.of !== 10) fail("Ann came to all 10, counted from her first meeting", by.a);
if (by.b.weight !== 0.5) fail("Bo came to 5 of 10", by.b);
if (by.c.basis !== "new" || by.c.weight !== 0) fail("Cy has no marked meeting since joining", by.c);
// Jordan's example: 1 of the last 12 months counts 0.08.
const m12 = Array.from({ length: 12 }, (_, i) => ({ id: "y" + i, date: `2026-${String(i + 1).padStart(2, "0")}-05` }));
const qAtt = [...m12.map((m) => ({ meeting_id: m.id, person_id: "r" })), { meeting_id: "y0", person_id: "q" }];
const one = attendanceWeights([{ id: "q", name: "Q", joined_at: "2025-01-01" }, { id: "r", name: "R", joined_at: "2025-01-01" }], m12, qAtt, today, qAtt);
// Half for coming, half for finishing (Jordan, 12 Dec): R came to all 12 and finished 6 = 18/24 = 0.75; Q came once, didn't finish = 1/24.
const half = attendanceWeights([{ id: "q", name: "Q", joined_at: "2025-01-01" }, { id: "r", name: "R", joined_at: "2025-01-01" }], m12, qAtt, today, m12.slice(0, 6).map((m) => ({ meeting_id: m.id, person_id: "r" })));
if (half.weights[1].weight !== 0.75 || half.weights[1].finished !== 6) fail("12 came, 6 finished", half.weights[1]);
if (half.weights[0].weight !== 0.04) fail("1 came, none finished", half.weights[0]);
// Finished without coming still counts half for that meeting.
const missed = attendanceWeights([{ id: "q", name: "Q", joined_at: "2025-01-01" }, { id: "r", name: "R", joined_at: "2025-01-01" }], m12, qAtt, today, [{ meeting_id: "y0", person_id: "q" }, { meeting_id: "y1", person_id: "q" }]);
if (missed.weights[0].weight !== 0.13) fail("came 1, finished 2 = 3/24", missed.weights[0]);
if (one.weights[0].weight !== 0.08) fail("1 of 12", one.weights[0]);
// Zed 3 of 10.
const zAtt = [...att, { meeting_id: "m0", person_id: "z" }, { meeting_id: "m1", person_id: "z" }, { meeting_id: "m2", person_id: "z" }];
const w0 = attendanceWeights([{ id: "z", name: "Zed", joined_at: "2025-01-01" }, ...members], meetings, zAtt, today, zAtt);
if (w0.weights[0].weight !== 0.3) fail("Zed 3 of 10", w0.weights[0]);
// No attendance marked: everyone 1.
if (attendanceWeights(members, meetings, [], today).weights.some((x) => x.weight !== 1)) fail("no record", 0);
// Order: by earned share; the last proposer goes to the back; ties broken the same way every time.
const order = proposerOrder(w.weights, [{ proposer_id: "a", status: "closed", created_at: "2026-11-01" }], "club");
if (order.at(-1).person_id !== "a") fail("last proposer to the back", order);
if (order[0].person_id !== "b") fail("Bo is owed most (Cy has earned nothing)", order);
// Weights 1, 0.5, 0.5: over 8 picks the first proposes about half of them (the last proposer always sits one out).
const three = [{ person_id: "p", name: "P", weight: 1 }, { person_id: "q", name: "Q", weight: 0.5 }, { person_id: "r", name: "R", weight: 0.5 }];
let past = [];
for (let i = 0; i < 8; i++) {
  const next = nextProposer(proposerOrder(three, past, "club"), null).person_id;
  past.push({ proposer_id: next, status: "closed", created_at: `2026-0${i + 1}-01` });
}
const count = (id) => past.filter((r) => r.proposer_id === id).length;
if (count("p") !== 4 || count("q") !== 2 || count("r") !== 2) fail("4, 2, 2 of 8 picks", past);
// Tie: same seed, same order; next in line when the first isn't there.
const tied = [{ person_id: "x", name: "X", weight: 1 }, { person_id: "y", name: "Y", weight: 1 }];
const first = proposerOrder(tied, [], "s");
if (first.map((x) => x.person_id).join() !== proposerOrder(tied, [], "s").map((x) => x.person_id).join()) fail("ties are stable", first);
if (nextProposer(first, new Set([first[1].person_id])).person_id !== first[1].person_id) fail("next in line who is here", first);
// Tally: weighted +1/-1.
const t = tally(["x", "y", "z"], [
  { first_id: "x", last_id: "z", weight: 1 },
  { first_id: "y", last_id: "x", weight: 0.5 },
  { first_id: "y", last_id: "z", weight: 0.4 },
]);
if (t.top.join() !== "y" || t.totals[0].score !== 0.9) fail("tally", t);
if (tally(["x", "y"], [{ first_id: "x", last_id: "y", weight: 1 }, { first_id: "y", last_id: "x", weight: 1 }]).top.length !== 2) fail("tie", 0);
// Length rule: at most one over.
if (!lengthCheck([{ pages: 250 }, { pages: 300 }, { pages: 800 }], "pages", 300).ok) fail("one long is fine", 0);
if (lengthCheck([{ pages: 250 }, { pages: 801 }, { pages: 800 }], "pages", 300).ok) fail("two long", 0);
if (lengthCheck([{ hours: 9 }, {}, { hours: 4 }], "hours", 10).ok) fail("unknown length", 0);
if (!lengthCheck([{}, {}, {}], "pages", null).ok) fail("no limit", 0);
if (lengthCheck([{ pages: 250 }, { pages: 300 }, { pages: 800 }], "pages", 300, "hard").ok) fail("hard cap", 0);
if (!lengthCheck([{ pages: 250 }, { pages: 300 }, { pages: 290 }], "pages", 300, "hard").ok) fail("hard cap ok", 0);
console.log("check_pick_math: ok");

// Spin the wheel (Jordan, 14 Dec): who's on it, and when everyone goes back on.
{
  const { wheelCycle, wheelEntrants } = await import("../src/lib/pick-math.ts");
  const ids = ["a", "b", "c"];
  const pick = (id, day, status = "closed") => ({ proposer_id: id, status, created_at: `2026-0${day}-01T00:00:00Z` });
  let cy = wheelCycle(ids, []);
  if (cy.had.length || cy.turn !== 1) fail("no picks yet", cy);
  cy = wheelCycle(ids, [pick("b", 2), pick("a", 1), pick("c", 3, "cancelled")]);
  if (cy.had.join() !== "a,b" || cy.turn !== 1) fail("a and b have picked; a cancelled pick doesn't count", cy);
  let w = wheelEntrants(["a", "c"], cy.had);
  if (w.on.join() !== "c" || w.fresh) fail("only c is here and hasn't picked", w);
  cy = wheelCycle(ids, [pick("a", 1), pick("b", 2), pick("c", 3)]);
  if (cy.had.length || cy.turn !== 2) fail("everyone has picked: everyone goes back on", cy);
  w = wheelEntrants(["a", "b"], ["a", "b"]);
  if (w.on.join() !== "a,b" || !w.fresh) fail("everyone here has picked: a new time around", w);
  cy = wheelCycle(ids, [pick("a", 1), pick("b", 2), pick("a", 3)]);
  if (cy.had.join() !== "a" || cy.turn !== 2) fail("a picked again: a new time around started then", cy);
  cy = wheelCycle(["a", "b"], [pick("a", 1), pick("x", 2)]);
  if (cy.had.join() !== "a") fail("a former member's pick isn't listed", cy);
  if (wheelEntrants([], []).on.length) fail("nobody here, nobody on the wheel", 0);
}
