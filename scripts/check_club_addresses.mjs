// Club web addresses (src/lib/club-address.ts): place then name, and old addresses redirect with their sub-path.
import { clubAddress, movedPath, numbered, typedAddress } from "../src/lib/club-address.ts";
const fail = (m, x) => { console.error("check_club_addresses: FAIL", m, JSON.stringify(x)); process.exit(1); };
const eq = (got, want, m) => { if (got !== want) fail(m, { got, want }); };

eq(clubAddress("Dad Book Club", "Provo, Utah", false), "provo-dad-book-club", "place then name");
eq(clubAddress("Man Book Club", "Bentonville, Arkansas", false), "bentonville-man-book-club", "Micah's club");
eq(clubAddress("21st Century Parenting Book Club", "Provo, Utah", true), "virtual-21st-century-parenting-book-club", "virtual clubs say virtual, not their city");
eq(clubAddress("Virtual Parents Book Club", null, true), "virtual-parents-book-club", "no virtual-virtual");
eq(clubAddress("Provo Book Club", "Provo, Utah", false), "provo-book-club", "no provo-provo");
eq(clubAddress("Moms & Mysteries", "São Paulo", false), "sao-paulo-moms-and-mysteries", "accents and ampersands");
eq(clubAddress("Book Club", "", false), "book-club", "no place");
eq(clubAddress("Saint Mary’s Readers", "Boise", false), "boise-saint-marys-readers", "apostrophes vanish");
const long = clubAddress("The Extremely Long And Wonderful Gathering Of Readers Who Like Books", "Salt Lake City, Utah", false);
if (long.length > 60 || long.endsWith("-") || !"salt-lake-city-the-extremely-long-and-wonderful-gathering-of".startsWith(long)) fail("cut at a whole word within 60", long);
eq(numbered("provo-dad-book-club", 1), "provo-dad-book-club", "first try has no number");
eq(numbered("provo-dad-book-club", 2), "provo-dad-book-club-2", "clash gets a number");
if (numbered(long, 12).length > 60) fail("numbered stays within 60", numbered(long, 12));

eq(typedAddress("  Dad Book Club!! ").slug, "dad-book-club", "typed address cleaned");
eq(typedAddress("https://readupstream.org/c/My-Club").slug, "my-club", "pasted full link");
eq(typedAddress("ab").ok, false, "too short");

const moved = new Map([
  ["bentonville-readers", "bentonville-man-book-club"],
  ["provo-dads", "provo-dad-book-club"],
  ["provo-dads-2", "provo-dad-book-club"],
  ["read-upstream-parents", "virtual-21st-century-parenting-book-club"],
]);
eq(movedPath("/c/bentonville-readers/organize", moved), "/c/bentonville-man-book-club/organize", "Micah's organizer link");
eq(movedPath("/c/provo-dads", moved), "/c/provo-dad-book-club", "club page");
eq(movedPath("/c/provo-dads/", moved), "/c/provo-dad-book-club/", "trailing slash");
eq(movedPath("/c/provo-dads/m/3/calendar", moved), "/c/provo-dad-book-club/m/3/calendar", "calendar file");
eq(movedPath("/c/provo-dads/join", moved), "/c/provo-dad-book-club/join", "invite link");
eq(movedPath("/c/provo-dads-2/past", moved), "/c/provo-dad-book-club/past", "the old duplicate page");
eq(movedPath("/api/v1/clubs/read-upstream-parents", moved), "/api/v1/clubs/virtual-21st-century-parenting-book-club", "open data API");
eq(movedPath("/c/provo-dad-book-club/m/1", moved), null, "current address is left alone");
eq(movedPath("/c/someone-else", moved), null, "unknown club is left alone");
eq(movedPath("/c/provo-dadsx", moved), null, "no prefix matching");
eq(movedPath("/books/provo-dads", moved), null, "only club paths");
console.log("check_club_addresses: ok");
