// Book picks by turns: attendance weights, the proposer draw, the tally and the length rule (src/lib/pick-math.ts).
import { attendanceWeights, proposerOdds, draw, tally, lengthCheck } from "../src/lib/pick-math.ts";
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
// Odds: last proposer sits out; longer waits count more.
const odds = proposerOdds(w.weights, [{ proposer_id: "a", status: "closed", created_at: "2026-11-01" }, { proposer_id: "b", status: "closed", created_at: "2026-10-01" }]);
const o = Object.fromEntries(odds.map((x) => [x.person_id, x]));
if (o.a.chance !== 0) fail("last proposer sits out", odds);
if (o.c.waited !== 3 || o.c.chance !== 0) fail("never proposed, but no attendance yet: no chance", odds);
// Only who came to the latest meeting can be drawn.
const only = proposerOdds(w.weights, [], new Set(["b"]));
if (only.find((x) => x.person_id === "b").chance !== 1) fail("eligible only", only);
if (Math.abs(odds.reduce((s, x) => s + x.chance, 0) - 1) > 1e-9) fail("chances add to 1", odds);
if (draw(odds, 0) === "a" || draw(odds, 0.9999) === "a") fail("draw never picks a zero chance", odds);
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
