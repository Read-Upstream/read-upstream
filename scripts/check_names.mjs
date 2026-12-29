// Member display names and initials (src/lib/names.ts): full name or first name with last initial.
import { initials, shownName } from "../src/lib/names.ts";
const fail = (m, x) => { console.error("check_names: FAIL", m, JSON.stringify(x)); process.exit(1); };
const eq = (got, want, m) => { if (got !== want) fail(m, { got, want }); };

// initials
eq(initials("Jordan Clive"), "JC", "two-word name");
eq(initials("Jordan"), "JO", "one-word name uses first two letters");
eq(initials("J"), "J", "single-letter name");
eq(initials("Samira Rae Patel"), "SP", "three-word name uses first and last words");
eq(initials("  Jordan   Clive  "), "JC", "extra spaces around and between words");
eq(initials("  Jordan  "), "JO", "extra spaces around one-word name");
eq(initials(""), "?", "empty name");
eq(initials("   "), "?", "whitespace-only name");
eq(initials("Jordan clive"), "JC", "lowercase last name");
eq(initials("jordan"), "JO", "lowercase one-word name");

// shownName with last-initial setting on
eq(shownName("Jordan Clive", true), "Jordan C.", "two-word name with last initial only");
eq(shownName("Jordan", true), "Jordan", "one-word name with last initial only");
eq(shownName("Samira Rae Patel", true), "Samira P.", "three-word name with last initial only");
eq(shownName("  Jordan   Clive  ", true), "Jordan C.", "extra spaces with last initial only");
eq(shownName("  Jordan  ", true), "Jordan", "one-word name with extra spaces");
eq(shownName("", true), "", "empty name with last initial only");
eq(shownName("   ", true), "   ", "whitespace-only name with last initial only");
eq(shownName("Jordan clive", true), "Jordan C.", "lowercase last name is uppercased");

// shownName with last-initial setting off (false, null, undefined)
eq(shownName("Jordan Clive", false), "Jordan Clive", "last initial off keeps full name");
eq(shownName("Jordan Clive", null), "Jordan Clive", "null setting keeps full name");
eq(shownName("Jordan Clive", undefined), "Jordan Clive", "undefined setting keeps full name");
eq(shownName("Jordan", false), "Jordan", "one-word name with last initial off");
eq(shownName("Samira Rae Patel", false), "Samira Rae Patel", "three-word name with last initial off");
eq(shownName("  Jordan   Clive  ", false), "Jordan   Clive", "extra outer spaces trimmed when last initial off");
eq(shownName("", false), "", "empty name with last initial off");
eq(shownName("Jordan clive", false), "Jordan clive", "lowercase last name kept as typed when last initial off");

console.log("check_names: ok");
