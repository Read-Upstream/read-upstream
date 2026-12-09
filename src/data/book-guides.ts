/**
 * Club guides for book pages. Original writing, CC BY 4.0 like the rest of the site's content.
 * Drafted with AI and marked "draft" until a club organizer or Jordan reviews it (the First Rungs rule).
 * Never paste text from Wikipedia, publishers' guides or other sites here: link to them instead.
 * In-copyright books: facts only, and quote at most one short line.
 */

export type GuideStatus = "draft" | "reviewed";

export type BookGuide = {
  slug: string;
  status: GuideStatus;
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
  meetings: { chapters: string; title: string; questions: string[] }[];
  awards?: string[];
  further: { label: string; url: string; by: string }[];
  sources: { label: string; url: string; by: string }[];
  credits: string[];
  changelog: { version: string; date: string; note: string }[];
};

const DRAFT_CREDIT = "Drafted with AI for Read Upstream; awaiting review by a club organizer.";

export const GUIDES: BookGuide[] = [
  {
    slug: "anne-of-green-gables",
    status: "draft",
    version: "0.1.0",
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
    meetings: [
      {
        chapters: "Chapters 1–10",
        title: "The wrong orphan",
        questions: [
          "Marilla decides to keep Anne after a single day. What tips her?",
          "Anne renames the places around her (the White Way of Delight, the Lake of Shining Waters). Why does naming things matter so much to her?",
          "Anne’s apology to Mrs. Lynde is either sincere or a performance. Which do you think, and does it matter?",
        ],
      },
      {
        chapters: "Chapters 11–19",
        title: "School, Diana and disasters",
        questions: [
          "Anne calls Diana a kindred spirit. Who would you have called one at eleven? Who would you now?",
          "The slate over Gilbert’s head: is Anne right to hold the grudge?",
          "Which of Anne’s disasters made you laugh hardest, and what does it show about her?",
        ],
      },
      {
        chapters: "Chapters 20–28",
        title: "Imagination gone wrong",
        questions: [
          "Several of Anne’s troubles come from imagining too much. Where is the line between a rich imagination and a runaway one?",
          "Matthew buys the puffed sleeves. What does that scene tell you about how quiet people show love?",
          "How have Marilla and Anne each changed so far?",
        ],
      },
      {
        chapters: "Chapters 29–38",
        title: "Queen’s and the bend in the road",
        questions: [
          "Anne becomes quieter as she gets older. Is that a loss, a gain, or both?",
          "What do you make of the choice Anne makes in the last chapters?",
          "“The bend in the road”: what does Anne mean by it, and has your own life had one?",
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
    changelog: [{ version: "0.1.0", date: "2026-12-09", note: "First draft: summary, kids notes, four-meeting plan with 13 questions." }],
  },
  {
    slug: "the-great-gatsby",
    status: "draft",
    version: "0.1.0",
    updated: "2026-12-09",
    summary:
      "Nick Carraway rents a small house on Long Island in the summer of 1922, next door to a mansion where a mysterious millionaire throws enormous parties. Across the bay live Nick’s cousin Daisy and her husband Tom. Nick is drawn into his neighbor’s one great hope, and watches what it costs everyone.",
    whyNow:
      "It is short enough for one month and rich enough for three meetings. A story about a man who builds an entire glittering life to be seen by one person has a lot to say to anyone who has ever curated a feed.",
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
    meetings: [
      {
        chapters: "Chapters 1–3",
        title: "Two Eggs and a party",
        questions: [
          "Nick says he is inclined to reserve all judgments. By the end of chapter 3, is he?",
          "What do Gatsby’s parties tell you before you meet him?",
          "Tom, Daisy and Jordan each perform a version of themselves. Which performance convinces you least?",
        ],
      },
      {
        chapters: "Chapters 4–6",
        title: "The man behind the parties",
        questions: [
          "Gatsby’s story about his past keeps changing. Does knowing the truth make him more sympathetic or less?",
          "The tea at Nick’s house: what is Gatsby actually hoping will happen?",
          "Can you repeat the past? Gatsby says of course you can. What do you think?",
        ],
      },
      {
        chapters: "Chapters 7–9",
        title: "The hottest day of the summer",
        questions: [
          "Who is most responsible for what happens after the Plaza Hotel scene?",
          "Nick calls Tom and Daisy careless people. Is that a fair word?",
          "Why does so much of the book come down to who shows up at the end?",
          "Is Gatsby great? In what sense?",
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
    changelog: [{ version: "0.1.0", date: "2026-12-09", note: "First draft: summary, kids notes, three-meeting plan with 10 questions." }],
  },
  {
    slug: "to-kill-a-mockingbird",
    status: "draft",
    version: "0.1.0",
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
    meetings: [
      {
        chapters: "Chapters 1–11 (Part One)",
        title: "Boo Radley’s house",
        questions: [
          "What do the kids’ games about Boo Radley say about how a town decides who someone is?",
          "Atticus tells Scout to climb into someone’s skin and walk around in it. Where does Scout manage that in Part One, and where does she fail?",
          "Mrs. Dubose: why does Atticus make Jem read to her, and what does he mean by real courage?",
        ],
      },
      {
        chapters: "Chapters 12–21",
        title: "The trial",
        questions: [
          "Calpurnia lives in two worlds. What does Scout learn at her church?",
          "The night at the jail: why does Scout’s small talk work when nothing else would?",
          "What does Atticus believe a courtroom can do, and what does the verdict say about that belief?",
        ],
      },
      {
        chapters: "Chapters 22–31",
        title: "After the verdict",
        questions: [
          "Jem takes the verdict harder than Scout. Why?",
          "Who in Maycomb changes because of the trial, and who doesn’t?",
          "What does the title mean by the end of the book?",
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
    changelog: [{ version: "0.1.0", date: "2026-12-09", note: "First draft: summary, kids notes, three-meeting plan with 10 questions. In copyright, so no text analysis." }],
  },
];

export function guideFor(slug: string) {
  return GUIDES.find((g) => g.slug === slug) ?? null;
}
