/**
 * Books existing Read Upstream book clubs have read, for the homepage row.
 * Bentonville: Man Book Club's reading history (Micah Roberts's sheet "Man Book Club", Historic List tab), 2023 to 2026,
 * with the club's own rating where it gave one. Titles and authors tidied (typos fixed, missing authors filled in).
 * Provo: Dad Book Club's meetings (supabase/migrations/0002_seed_provo.sql).
 */
export type ClubRead = { t: string; a: string; club: string; year: number; rating?: number; cover?: string };

export const CLUBS = [
  { name: "Man Book Club", place: "Bentonville, AR", founded: "February 2018", key: "bentonville" },
  { name: "Dad Book Club", place: "Provo, UT", founded: "November 2026", key: "provo" },
] as const;

const P = "Dad Book Club";
const B = "Man Book Club";

/** The two books to put in the middle of the row, in order. */
export const CENTRE: ClubRead[] = [
  { t: "The New Dark Ages", a: "James Marriott", club: P, year: 2026, cover: "https://images1.penguinrandomhouse.com/cover/9780385552943" },
  { t: "How the West Won", a: "Rodney Stark", club: P, year: 2026, cover: "https://covers.openlibrary.org/b/id/7279432-M.jpg" },
];

export const CLUB_READS: ClubRead[] = [
  { t: "Legacy of Ashes", a: "Tim Weiner", club: B, year: 2026 },
  { t: "Jaws", a: "Peter Benchley", club: B, year: 2026, rating: 2.5 },
  { t: "The Looming Tower", a: "Lawrence Wright", club: B, year: 2026, rating: 4.5 },
  { t: "1929", a: "Andrew Ross Sorkin", club: B, year: 2026, rating: 4 },
  { t: "Killing England", a: "Bill O'Reilly and Martin Dugard", club: B, year: 2026, rating: 4 },
  { t: "Alone at Dawn", a: "Dan Schilling and Lori Longfritz", club: B, year: 2026, rating: 4 },
  { t: "Marco Polo: From Venice to Xanadu", a: "Laurence Bergreen", club: B, year: 2026, rating: 2.5 },
  { t: "Valiant Ambition", a: "Nathaniel Philbrick", club: B, year: 2026, rating: 3 },
  { t: "The Killer Angels", a: "Michael Shaara", club: B, year: 2026, rating: 3 },
  { t: "The Great Escape", a: "Paul Brickhill", club: B, year: 2026, rating: 4 },
  { t: "The Screwtape Letters", a: "C. S. Lewis", club: B, year: 2025, rating: 5 },
  { t: "With the Old Breed", a: "E. B. Sledge", club: B, year: 2025, rating: 5 },
  { t: "The Code Breaker", a: "Walter Isaacson", club: B, year: 2025 },
  { t: "The Spy and the Traitor", a: "Ben Macintyre", club: B, year: 2025, rating: 4 },
  { t: "The Snakehead", a: "Patrick Radden Keefe", club: B, year: 2025, rating: 3.5 },
  { t: "All Creatures Great and Small", a: "James Herriot", club: B, year: 2025, rating: 4 },
  { t: "Chaos", a: "Tom O'Neill", club: B, year: 2025, rating: 4 },
  { t: "The Righteous Mind", a: "Jonathan Haidt", club: B, year: 2025, rating: 3.5 },
  { t: "Masters of the Air", a: "Donald L. Miller", club: B, year: 2025, rating: 3.5 },
  { t: "Hero of the Empire", a: "Candice Millard", club: B, year: 2025, rating: 3 },
  { t: "1984", a: "George Orwell", club: B, year: 2024, rating: 3.5 },
  { t: "Confronting the Presidents", a: "Bill O'Reilly and Martin Dugard", club: B, year: 2024, rating: 3 },
  { t: "Hillbilly Elegy", a: "J. D. Vance", club: B, year: 2024, rating: 3 },
  { t: "American Kingpin", a: "Nick Bilton", club: B, year: 2024, rating: 4.5 },
  { t: "The Wide Wide Sea", a: "Hampton Sides", club: B, year: 2024, rating: 4.5 },
  { t: "The Mysterious Case of Rudolf Diesel", a: "Douglas Brunt", club: B, year: 2024, rating: 4.5 },
  { t: "Made in America", a: "Sam Walton with John Huey", club: B, year: 2024, rating: 4 },
  { t: "The Anxious Generation", a: "Jonathan Haidt", club: B, year: 2024, rating: 3.5 },
  { t: "Tip of the Spear", a: "Ryan Hendrickson", club: B, year: 2024, rating: 3 },
  { t: "Prisoners of Geography", a: "Tim Marshall", club: B, year: 2024, rating: 3.5 },
  { t: "Going Infinite", a: "Michael Lewis", club: B, year: 2024, rating: 4 },
  { t: "When McKinsey Comes to Town", a: "Walt Bogdanich and Michael Forsythe", club: B, year: 2024, rating: 2.5 },
  { t: "Killing the Witches", a: "Bill O'Reilly and Martin Dugard", club: B, year: 2023, rating: 3 },
  { t: "Schindler's List", a: "Thomas Keneally", club: B, year: 2023, rating: 4 },
  { t: "All the President's Men", a: "Bob Woodward and Carl Bernstein", club: B, year: 2023, rating: 3.5 },
  { t: "Robinson Crusoe", a: "Daniel Defoe", club: B, year: 2023, rating: 3 },
  { t: "The Real Anthony Fauci", a: "Robert F. Kennedy Jr.", club: B, year: 2023, rating: 2 },
  { t: "Into Thin Air", a: "Jon Krakauer", club: B, year: 2023, rating: 2 },
  { t: "Wild at Heart", a: "John Eldredge", club: B, year: 2023, rating: 4 },
  { t: "The Wager", a: "David Grann", club: B, year: 2023, rating: 3.5 },
  { t: "The Right Stuff", a: "Tom Wolfe", club: B, year: 2023, rating: 3.5 },
];
