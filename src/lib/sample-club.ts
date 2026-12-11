/**
 * An invented club for /bring: a parents' book club that has met for years, shown through the real organizer
 * dashboard (ClubDashboard) so an organizer sees what they get (Jordan, 11 Dec). Every name, count and rating here
 * is made up. No real club's data, and nothing is read from the database. The books are real catalog books, so the
 * covers, types and tags come from the catalog the same way a real club's do.
 *
 * The club has met since September 2019, on the second Tuesday of every month from September to June. Dates are
 * worked out from today, so the sample always looks current.
 */
import type { Dashboard, MeetingStat, MemberStat, Upcoming } from "@/lib/dashboard";
import genres from "@/data/book-genres.json";
import { bookByTitle, bookCover } from "@/lib/books";
import { GENRES, genreLabel } from "@/lib/genres";
import { topTags } from "@/lib/tags";
import { todayISO } from "@/lib/dates";

export const SAMPLE_CLUB = {
  name: "Cedar Hollow Parents' Book Club",
  slug: "sample",
  schedule: "Second Tuesday, 7:30 pm",
  place: "The Hendersons' front room",
};

/** The club's books, oldest first, one per meeting. */
const READ = [
  "The Great Gatsby", "Pride and Prejudice", "Things Fall Apart", "Man's Search for Meaning", "Rebecca",
  "The Old Man and the Sea", "Fahrenheit 451", "Jane Eyre", "The Count of Monte Cristo", "Gilead",
  "East of Eden", "The Road", "Endurance", "To Kill A Mockingbird", "Frankenstein",
  "The Screwtape Letters", "And Then There Were None", "Unbroken", "Little Women", "A Tale of Two Cities",
  "Never Let Me Go", "The Kite Runner", "Brave New World", "Walden", "The Book Thief",
  "Lonesome Dove", "Crime and Punishment", "Peace Like a River", "Animal Farm", "The Help",
  "Watership Down", "The Remains of the Day", "Slaughterhouse-Five", "Hannah Coulter", "The Boys in the Boat",
  "Life of Pi", "Mere Christianity", "Anna Karenina", "Station Eleven", "In Cold Blood",
  "The Hobbit", "Americanah", "All Quiet on the Western Front", "Jayber Crow", "The Martian",
  "Wuthering Heights", "Educated", "Lord of the Flies", "The Pillars of the Earth", "Death Comes for the Archbishop",
  "Into Thin Air", "Great Expectations", "The Color Purple", "A Gentleman in Moscow", "Of Mice and Men",
  "Dune", "The Autobiography of Malcolm X", "Middlemarch", "The Grapes of Wrath", "Atonement",
  "Cry, the Beloved Country", "1984", "The Secret History", "Persuasion", "The Anxious Generation",
  "For Whom the Bell Tolls", "The Bridge of San Luis Rey", "White Teeth", "Moby-Dick", "Their Eyes Were Watching God",
  "Wolf Hall", "The Brothers Karamazov", "Project Hail Mary", "A Separate Peace", "The Stranger",
  "Amusing Ourselves to Death", "My Antonia", "Silas Marner", "Emma", "The Corrections",
];
const NEXT = ["Lincoln in the Bardo", "Kristin Lavransdatter"];

const PEOPLE = [
  "Sarah K.", "Dan P.", "Megan R.", "Tom H.", "Priya S.", "Luke M.", "Anna W.", "Ben C.",
  "Hannah L.", "Chris D.", "Rachel T.", "Josh B.", "Emily F.", "Matt G.", "Grace N.", "Sam O.",
];

/** A fixed pseudo-random sequence, so the sample is the same on every build. */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

/** The second Tuesday of a month (month 1-12), as YYYY-MM-DD. */
function secondTuesday(y: number, m: number) {
  const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const day = 1 + ((2 - first + 7) % 7) + 7;
  return `${y}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** Meeting dates from September 2019, skipping July and August, up to the next two. */
function meetingDates(today: string) {
  const past: string[] = [];
  const ahead: string[] = [];
  let y = 2019;
  let m = 9;
  while (ahead.length < NEXT.length) {
    if (m !== 7 && m !== 8) {
      const d = secondTuesday(y, m);
      (d < today ? past : ahead).push(d);
    }
    m = m === 12 ? 1 : m + 1;
    if (m === 1) y++;
  }
  return { past, ahead };
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

/** The sample club's organizer dashboard, shaped exactly like a real one from dashboardFor(). */
export function sampleDashboard(today = todayISO()): Dashboard {
  const r = rng(20190910);
  const { past, ahead } = meetingDates(today);
  const books = past.map((_, i) => READ[i % READ.length]);

  const meetings: MeetingStat[] = past.map((date, i) => {
    const came = 6 + Math.round(r() * 4) + Math.min(4, Math.floor(i / 18));
    const rated = Math.max(3, came - Math.round(r() * 2));
    const finished = Math.max(1, rated - Math.round(r() * 3.5));
    const stars = Math.round((3.1 + r() * 1.8) * 10) / 10;
    return { number: i + 1, date, title: books[i], came, rated, finished, stars, questions: 3 + Math.round(r() * 5) };
  });
  const history = [...meetings].reverse();

  const last12 = meetings.slice(-12);
  const prev12 = meetings.slice(-24, -12);
  const chart = meetings.slice(-24).map((m, i, xs) => ({
    number: m.number,
    date: m.date,
    title: m.title,
    count: m.came!,
    avg: avg(xs.slice(Math.max(0, i - 5), i + 1).map((x) => x.came!))!,
  }));
  const best = [...meetings].sort((a, b) => b.came! - a.came! || b.number - a.number)[0];

  const years = new Map<number, number>();
  for (const m of meetings) years.set(Number(m.date.slice(0, 4)), (years.get(Number(m.date.slice(0, 4))) ?? 0) + 1);

  const G = genres as Record<string, string>;
  const byGenre = new Map<string, number>();
  for (const t of books) {
    const b = bookByTitle(t);
    const code = b ? G[String(b.id)] : undefined;
    if (code) byGenre.set(code, (byGenre.get(code) ?? 0) + 1);
  }
  const targets: Record<string, number> = { L: 40, H: 15, B: 15, T: 10, I: 10 };
  const genreRows = GENRES.filter((g) => byGenre.has(g.code))
    .map((g) => ({ code: g.code, label: genreLabel(g.code), books: byGenre.get(g.code)!, target: targets[g.code] ?? null }))
    .sort((a, b) => b.books - a.books);

  const stat = (m: MeetingStat) => ({ number: m.number, title: m.title!, date: m.date, rating: m.stars, rated: m.rated, finishRate: m.finished / m.rated });
  const topRated = [...meetings].sort((a, b) => b.stars! - a.stars! || b.number - a.number).slice(0, 5).map(stat);
  const leastFinished = last12.map(stat).sort((a, b) => a.finishRate! - b.finishRate!).slice(0, 3);

  const lastDate = past[past.length - 1];
  const members: MemberStat[] = PEOPLE.map((name, i) => {
    const quiet = i === 11 || i === 14;
    const came = quiet ? 4 + (i % 3) : Math.max(5, 12 - Math.floor(r() * 6) - (i > 9 ? 2 : 0));
    return {
      id: `sample-${i}`,
      name,
      role: i < 2 ? "organizer" : "member",
      came,
      streak: quiet ? 0 : Math.max(2, came - Math.round(r() * 6)),
      reviews: Math.round(came * (2 + r() * 4)),
      lastCame: quiet ? past[past.length - 4 - (i % 2)] : lastDate,
      quiet,
    };
  });

  const upcoming = (date: string, i: number): Upcoming => ({
    number: meetings.length + i + 1,
    date,
    title: i === 0 ? NEXT[0] : null,
    author: i === 0 ? bookByTitle(NEXT[0])?.a ?? null : null,
    cover: i === 0 ? bookCover(NEXT[0]) : null,
    time: "7:30 pm",
    place: i === 0 ? SAMPLE_CLUB.place : null,
    host: i === 0 ? "Megan R." : null,
    questions: i === 0 ? 4 : 0,
    rsvp: i === 0 ? { yes: 9, maybe: 2, no: 1, none: 4, noneNames: ["Josh B.", "Grace N.", "Matt G.", "Sam O."] } : { yes: 0, maybe: 0, no: 0, none: 16, noneNames: [] },
    missing: i === 0 ? [] : ["a book"],
  });

  const weeks = Array.from({ length: 8 }, (_, i) => {
    const d = new Date(today + "T12:00:00Z");
    d.setUTCDate(d.getUTCDate() - 7 * (7 - i));
    return { week: d.toISOString().slice(0, 10), count: [1, 0, 2, 1, 0, 3, 1, 2][i] };
  });

  return {
    since: past[0],
    booksRead: meetings.length,
    rating: { value: avg(meetings.map((m) => m.stars!)), books: meetings.length },
    finish: { rate: last12.reduce((a, m) => a + m.finished, 0) / last12.reduce((a, m) => a + m.rated, 0), meetings: 12 },
    attendance: { avg: avg(last12.map((m) => m.came!)), prevAvg: avg(prev12.map((m) => m.came!)), marked: meetings.length },
    active: { count: 14, of: PEOPLE.length },
    next: upcoming(ahead[0], 0),
    later: ahead.slice(1).map((d, i) => upcoming(d, i + 1)),
    undatedLater: 0,
    chart,
    best: { count: best.came!, title: best.title, date: best.date },
    years: [...years].map(([year, n]) => ({ year, books: n })).sort((a, b) => a.year - b.year),
    genres: genreRows,
    tagged: genreRows.reduce((a, g) => a + g.books, 0),
    topTags: topTags([...books].reverse(), 5).map((t) => t.label),
    topRated,
    leastFinished,
    members,
    picking: { mode: "vote", open: 7, proposers: 5, voters: 9, leading: { title: NEXT[1], votes: 5 } },
    growth: { newThisYear: 4, total: PEOPLE.length, cameBack: 3, newcomers: 4, firstIn: null },
    signups: { total: 23, last30: 3, weeks },
    starter: null,
    history,
  };
}

/** What an organizer pastes to bring the club's history, and the books we find in it (the Check step). */
export const SAMPLE_PASTE = `Great Gatsby - Fitzgerald, Sept 2019
Pride and Prejudice, Oct 2019
Things Fall Apart (Achebe) Nov '19
Man's Search for Meaning - Dec 2019
Rebecca, du Maurier, January 2020`;

export function samplePastRows() {
  const months = ["Sep", "Oct", "Nov", "Dec", "Jan"];
  const years = [2019, 2019, 2019, 2019, 2020];
  return READ.slice(0, 5).map((t, i) => {
    const b = bookByTitle(t);
    return { title: b?.t ?? t, author: b?.a ?? null, cover: bookCover(t), month: months[i], year: years[i] };
  });
}
