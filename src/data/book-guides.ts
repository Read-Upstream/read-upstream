/**
 * Club guides for book pages. Original writing, CC BY 4.0 like the rest of the site's content.
 * Drafted with AI and checked against the listed sources. No review step (Jordan, 9 Dec): readers fix mistakes
 * through "Suggest a change", and every fix is a new version in the changelog.
 * Never paste text from Wikipedia, publishers' guides or other sites here: link to them instead.
 * In-copyright books: facts only, and quote at most one short line.
 */

export type BookGuide = {
  slug: string;
  version: string;
  updated: string; // YYYY-MM-DD
  /** Two or three sentences, no spoilers. */
  summary: string;
  whyNow: string;
  setting: { place: string; time: string };
  /** For books without text analysis: facts from the publisher or a library record. */
  facts?: { pages: number; edition: string; chapters: number; words?: number; wordsEstimated?: boolean; parts?: string };
  themes: string[];
  kids: { ages: string; short: string; mode: string; notes: string[] };
  /** Questions for one meeting on the finished book, in groups. */
  discussion: { title: string; questions: string[] }[];
  awards?: string[];
  further: { label: string; url: string; by: string }[];
  sources: { label: string; url: string; by: string }[];
  credits: string[];
  changelog: { version: string; date: string; note: string }[];
};

import { JSON_GUIDES } from "@/data/guides";
import { CLUB_BOOK_GUIDES } from "@/data/club-book-guides";

const DRAFT_CREDIT = "Drafted with AI for Read Upstream and checked against the sources listed.";

export const GUIDES: BookGuide[] = [
  {
    slug: "anne-of-green-gables",
    version: "0.2.0",
    updated: "2026-12-09",
    summary:
      "An elderly brother and sister on Prince Edward Island send for an orphan boy to help on their farm, and an eleven-year-old girl arrives instead. She talks without stopping, names everything she loves, and gets into trouble faster than anyone in Avonlea thought possible. Over five years she grows up, and the people around her soften in ways they did not expect.",
    whyNow:
      "Anne is what an unhurried imagination looks like: a kid with nothing but a window, a pond and a friend, inventing whole worlds out of them. It is funny on every page, it reads beautifully aloud, and it gives parents and kids the same book to love for different reasons.",
    setting: { place: "Avonlea, Prince Edward Island, Canada", time: "About five years of Anne’s life, from age 11 to 16, in the late 1800s" },
    themes: ["Belonging", "Imagination", "Friendship", "Growing up", "Pride and apology", "Rural life"],
    kids: {
      ages: "Read aloud from 8, alone from 10",
      short: "8 and up",
      mode: "A family read-aloud. Long descriptive passages early on; the chapters get livelier once school starts.",
      notes: [
        "A beloved character dies near the end. Worth knowing before you read it aloud.",
        "One chapter has a girl accidentally served currant wine; it is played for comedy.",
        "Old-fashioned words (brooch, manse, puffed sleeves) are part of the fun. See the word list below.",
      ],
    },
    discussion: [
      {
        title: "To open",
        questions: [
          "Which scene with Anne will you still remember in ten years, and why that one?",
          "Who changes more over the book, Anne or Marilla?",
        ],
      },
      {
        title: "The big questions",
        questions: [
          "Anne’s imagination gets her into trouble and also carries her through. Is the book on the side of imagination, or of growing out of it?",
          "Matthew and Marilla never planned to raise a girl. What does the book say about the families we don’t choose?",
          "Anne gives up something she worked hard for at the end. Was it the right choice, and was it really a sacrifice?",
          "Anne holds her grudge against Gilbert for years. What finally ends it, and what does it cost her to let go?",
        ],
      },
      {
        title: "Closer to home",
        questions: [
          "Anne had a window, a pond and one good friend, and invented whole worlds out of them. What would your kids invent with that little?",
          "Marilla loves Anne long before she says so. How do the people in your family show love they don’t put into words?",
          "Who was your kindred spirit at eleven? Who is it now?",
        ],
      },
      {
        title: "Last word",
        questions: [
          "Would you hand this book to a kid you know? Which kid, and why?",
        ],
      },
    ],
    further: [
      { label: "Anne of Green Gables", url: "https://en.wikipedia.org/wiki/Anne_of_Green_Gables", by: "Wikipedia" },
      { label: "L. M. Montgomery", url: "https://en.wikipedia.org/wiki/Lucy_Maud_Montgomery", by: "Wikipedia" },
    ],
    sources: [
      { label: "Anne of Green Gables, ebook #45", url: "https://www.gutenberg.org/ebooks/45", by: "Project Gutenberg" },
    ],
    credits: [DRAFT_CREDIT],
    changelog: [{ version: "0.1.0", date: "2026-12-09", note: "First draft: summary, kids notes, four-meeting plan with 13 questions." },
      { version: "0.2.0", date: "2026-12-09", note: "Questions rewritten for one meeting on the whole book: openers, big questions, closer to home, last word. Meeting plan removed." }],
  },
  {
    slug: "the-great-gatsby",
    version: "0.2.0",
    updated: "2026-12-09",
    summary:
      "Nick Carraway rents a small house on Long Island in the summer of 1922, next door to a mansion where a mysterious millionaire throws enormous parties. Across the bay live Nick’s cousin Daisy and her husband Tom. Nick is drawn into his neighbor’s one great hope, and watches what it costs everyone.",
    whyNow:
      "It is short enough to finish in a few evenings and rich enough to fill a long conversation. A story about a man who builds an entire glittering life to be seen by one person has a lot to say to anyone who has ever curated a feed.",
    setting: { place: "West Egg and East Egg, Long Island, and New York City", time: "Summer 1922" },
    themes: ["The American Dream", "Wealth and class", "Reinvention", "Memory and longing", "Carelessness"],
    kids: {
      ages: "14 and up",
      short: "14 and up",
      mode: "Best read alone, then discussed. Many high schools assign it, so a parent and teen can read it together.",
      notes: [
        "Affairs, heavy drinking and a domestic assault are part of the story.",
        "A violent death and its aftermath drive the final chapters.",
        "Some characters voice racist ideas of the period; the book presents them critically.",
      ],
    },
    discussion: [
      {
        title: "To open",
        questions: [
          "In one sentence: what is Gatsby actually after?",
          "Which character would you least want as a neighbor, and why?",
        ],
      },
      {
        title: "The big questions",
        questions: [
          "“Can’t repeat the past? Why of course you can!” Where does the book come down on that?",
          "Nick calls himself one of the few honest people he has ever known. Do you believe him by the end?",
          "Who is most responsible for how the summer ends?",
          "Nick calls Tom and Daisy careless people. Is carelessness the book’s real villain?",
          "Is Gatsby great? In what sense?",
        ],
      },
      {
        title: "Closer to home",
        questions: [
          "Gatsby builds a whole life to be seen by one person. What is the modern version of that, and have you ever done a small version of it?",
          "Money in this book buys almost everything except peace. What would you want your kids to take from that?",
          "Almost no one shows up for Gatsby at the end. Who would show up for you, and for whom would you show up?",
        ],
      },
      {
        title: "Last word",
        questions: [
          "Is this a book about the 1920s, or about now?",
        ],
      },
    ],
    further: [
      { label: "The Great Gatsby", url: "https://en.wikipedia.org/wiki/The_Great_Gatsby", by: "Wikipedia" },
      { label: "F. Scott Fitzgerald", url: "https://en.wikipedia.org/wiki/F._Scott_Fitzgerald", by: "Wikipedia" },
    ],
    sources: [
      { label: "The Great Gatsby, ebook #64317", url: "https://www.gutenberg.org/ebooks/64317", by: "Project Gutenberg" },
    ],
    credits: [DRAFT_CREDIT],
    changelog: [{ version: "0.1.0", date: "2026-12-09", note: "First draft: summary, kids notes, three-meeting plan with 10 questions." },
      { version: "0.2.0", date: "2026-12-09", note: "Questions rewritten for one meeting on the whole book: openers, big questions, closer to home, last word. Meeting plan removed." }],
  },
  {
    slug: "to-kill-a-mockingbird",
    version: "0.2.0",
    updated: "2026-12-09",
    summary:
      "Scout Finch grows up in a small Alabama town during the Depression with her brother Jem, their friend Dill and their widowed father Atticus, a lawyer. The kids spend summers daring each other toward the house of a neighbor no one ever sees. Then Atticus agrees to defend a Black man accused of a crime, and the town shows the kids what it is made of.",
    whyNow:
      "Few novels show a parent teaching courage so plainly, through what he does rather than what he says. It gives a club the hardest questions about justice, conscience and neighbors, seen through the eyes of a kid who is still working out what grown-ups mean.",
    setting: { place: "Maycomb, a fictional town in Alabama", time: "1933 to 1935" },
    facts: { pages: 281, edition: "Harper Perennial Modern Classics paperback", chapters: 31, words: 100000, wordsEstimated: true, parts: "Two parts: chapters 1–11 and 12–31" },
    themes: ["Justice", "Courage", "Conscience", "Race and prejudice", "Fathers and kids", "Small-town life"],
    kids: {
      ages: "13 and up; with a parent from 12",
      short: "12 and up",
      mode: "Worth reading alongside your teen. Many schools assign it in grade 8 or 9.",
      notes: [
        "Racial slurs appear often, in the voices of the town’s characters.",
        "The trial concerns an accusation of rape; it is discussed in court, not shown.",
        "There is an attack on kids late in the book and a death.",
      ],
    },
    discussion: [
      {
        title: "To open",
        questions: [
          "Which moment stayed with you most after you closed the book?",
          "Scout tells the story as an adult looking back. What does she understand now that she didn’t at the time?",
        ],
      },
      {
        title: "The big questions",
        questions: [
          "Atticus defines courage as doing something when you know you’re licked before you begin. Where else does the book show that kind of courage?",
          "Maycomb decides who Boo Radley is without ever knowing him. Who else does the town get wrong, and why?",
          "What does the trial show about what a courtroom, or one good man, can and can’t do?",
          "What does the title mean by the end of the book?",
        ],
      },
      {
        title: "Closer to home",
        questions: [
          "Atticus teaches mostly by what he does, not what he says. What are your kids learning from what you do?",
          "Climbing into someone’s skin and walking around in it: who in your own community is hardest for you to do that with?",
          "Jem takes the verdict harder than Scout. How do you talk with your kids about unfairness they see?",
        ],
      },
      {
        title: "Last word",
        questions: [
          "Atticus is held up as a model father. What would you borrow from him, and what would you do differently?",
        ],
      },
    ],
    awards: ["Pulitzer Prize for Fiction, 1961"],
    further: [
      { label: "To Kill a Mockingbird", url: "https://en.wikipedia.org/wiki/To_Kill_a_Mockingbird", by: "Wikipedia" },
      { label: "Harper Lee", url: "https://en.wikipedia.org/wiki/Harper_Lee", by: "Wikipedia" },
    ],
    sources: [
      { label: "To Kill a Mockingbird: publication, setting and awards", url: "https://en.wikipedia.org/wiki/To_Kill_a_Mockingbird", by: "Wikipedia" },
    ],
    credits: [DRAFT_CREDIT],
    changelog: [{ version: "0.1.0", date: "2026-12-09", note: "First draft: summary, kids notes, three-meeting plan with 10 questions. In copyright, so no text analysis." },
      { version: "0.2.0", date: "2026-12-09", note: "Questions rewritten for one meeting on the whole book: openers, big questions, closer to home, last word. Meeting plan removed." }],
  },
];

/** Guides written in batches for the rest of the catalog live in src/data/guides/<slug>.json (scripts/build_guides.py). */
const ALL: Map<string, BookGuide> = new Map([...Object.entries(JSON_GUIDES), ...GUIDES.map((g) => [g.slug, g] as const), ...CLUB_BOOK_GUIDES.map((g) => [g.slug, g] as const)]);

export function guideFor(slug: string) {
  return ALL.get(slug) ?? null;
}

export function allGuides() {
  return [...ALL.values()];
}
