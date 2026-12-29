// Read-a-thon reading times (src/lib/reading-times.ts): the reading inside a day's hours, overlaps joined, times
// outside the hours clipped, days past midnight, and the 12-hour and 24-hour text.
import { hasReadingTimes, otherTimes, readingMinutesOf, readingTimesText, readingWindows } from "../src/lib/reading-times.ts";
const fail = (m, x) => { console.error("check_reading_times: FAIL", m, JSON.stringify(x)); process.exit(1); };
const eq = (got, want, m) => { if (got !== want) fail(m, { got, want }); };
const eqJson = (got, want, m) => { if (JSON.stringify(got) !== JSON.stringify(want)) fail(m, { got, want }); };

// A day with no reading times: the whole day is reading.
const whole = { start: "10:00", end: "20:00" };
eqJson(readingWindows(whole), [{ s: 600, e: 1200 }], "no reading times: the whole day");
eq(hasReadingTimes(whole), false, "no reading times: not partial");
eq(readingMinutesOf(whole), 600, "no reading times: all 10 hours");
eq(readingTimesText(whole), "", "no reading times: no text");
eq(readingTimesText(whole, "24h"), "", "no reading times: no 24-hour text");

// Two reading times that overlap join into one.
const overlap = { start: "10:00", end: "20:00", reading: [{ start: "10:00", end: "13:00" }, { start: "12:00", end: "15:00" }] };
eqJson(readingWindows(overlap), [{ s: 600, e: 900 }], "overlapping reading times join");
eq(readingMinutesOf(overlap), 300, "overlapping reading times count once");
eq(readingTimesText(overlap), "Reading 10:00 AM–3:00 PM", "overlapping reading times text");
eq(readingTimesText(overlap, "24h"), "Reading 10:00–15:00", "overlapping reading times 24-hour text");

// One that falls partly outside the hours is clipped to them.
const partlyAfter = { start: "10:00", end: "20:00", reading: [{ start: "18:00", end: "22:00" }] };
eqJson(readingWindows(partlyAfter), [{ s: 1080, e: 1200 }], "reading time past the end is clipped");
eq(readingMinutesOf(partlyAfter), 120, "clipped reading time minutes");
eq(readingTimesText(partlyAfter), "Reading 6:00–8:00 PM", "clipped reading time text");
const partlyBefore = { start: "10:00", end: "20:00", reading: [{ start: "08:00", end: "12:00" }] };
eqJson(readingWindows(partlyBefore), [{ s: 600, e: 720 }], "reading time before the start is clipped");
eq(readingTimesText(partlyBefore), "Reading 10:00 AM–12:00 PM", "clipped at start text");

// One that falls fully outside the hours leaves the whole day as reading.
const outside = { start: "10:00", end: "20:00", reading: [{ start: "21:00", end: "22:00" }] };
eqJson(readingWindows(outside), [{ s: 600, e: 1200 }], "reading time fully outside: the whole day");
eq(hasReadingTimes(outside), false, "reading time fully outside: not partial");
eq(readingTimesText(outside), "", "reading time fully outside: no text");
const before = { start: "10:00", end: "20:00", reading: [{ start: "08:00", end: "09:00" }] };
eqJson(readingWindows(before), [{ s: 600, e: 1200 }], "reading time fully before the start: the whole day");
eq(readingTimesText(before), "", "reading time fully before the start: no text");

// An event from 8 PM to 2 AM with reading after midnight.
const late = { start: "20:00", end: "02:00", reading: [{ start: "00:30", end: "01:30" }] };
eqJson(readingWindows(late), [{ s: 1470, e: 1530 }], "reading after midnight");
eq(readingMinutesOf(late), 60, "reading after midnight minutes");
eq(readingTimesText(late), "Reading 12:30–1:30 AM", "reading after midnight 12-hour text");
eq(readingTimesText(late, "24h"), "Reading 00:30–01:30", "reading after midnight 24-hour text");
const lateAcross = { start: "20:00", end: "02:00", reading: [{ start: "23:00", end: "01:00" }] };
eqJson(readingWindows(lateAcross), [{ s: 1380, e: 1500 }], "reading across midnight");
eq(readingTimesText(lateAcross), "Reading 11:00 PM–1:00 AM", "reading across midnight 12-hour text");
eq(readingTimesText(lateAcross, "24h"), "Reading 23:00–01:00", "reading across midnight 24-hour text");

// 12-hour and 24-hour text: two reading times, and three joined with commas and "and".
const two = { start: "15:00", end: "20:00", reading: [{ start: "15:00", end: "16:30" }, { start: "18:00", end: "19:30" }] };
eq(readingTimesText(two), "Reading 3:00–4:30 PM and 6:00–7:30 PM", "two reading times 12-hour text");
eq(readingTimesText(two, "24h"), "Reading 15:00–16:30 and 18:00–19:30", "two reading times 24-hour text");
const three = { start: "10:00", end: "20:00", reading: [{ start: "10:00", end: "11:00" }, { start: "12:00", end: "13:00" }, { start: "14:00", end: "15:00" }] };
eq(readingTimesText(three), "Reading 10:00–11:00 AM, 12:00–1:00 PM and 2:00–3:00 PM", "three reading times 12-hour text");
eq(readingTimesText(three, "24h"), "Reading 10:00–11:00, 12:00–13:00 and 14:00–15:00", "three reading times 24-hour text");

// The time outside reading: before, between and after, with the organizer's names.
const gaps = otherTimes({ ...two, otherTime: ["Arrive", "Dinner", "Games"] });
eqJson(gaps, [
  { index: 1, start: 990, end: 1080, label: "Dinner" },
  { index: 2, start: 1170, end: 1200, label: "Games" },
], "time together between and after reading");

console.log("check_reading_times: ok");
