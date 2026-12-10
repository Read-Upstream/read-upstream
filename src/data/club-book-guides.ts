/**
 * Club guides for books that clubs here are reading right now, written ahead of their meetings.
 * Same rules as src/data/book-guides.ts: original writing, CC BY 4.0, drafted with AI, no quotes from the books
 * (both are in copyright), fixes through "Suggest a change".
 * Books a club added that aren’t on any list (How the West Won) can’t go through scripts/build_guides.py,
 * which only knows books.json, so they live here. Genre fixes for club-added books: CLUB_BOOK_GENRES.
 */
import type { BookGuide } from "@/data/book-guides";

const CREDIT = "Drafted with AI for Read Upstream from what is widely known about the book. Spot a mistake? Suggest a change.";

/** Genre codes (src/data/book-genres.json) for club-added books whose Open Library subjects mislead. */
export const CLUB_BOOK_GENRES: Record<string, string> = {
  "how-the-west-won": "T",
};

export const CLUB_BOOK_GUIDES: BookGuide[] = [
  {
    slug: "how-the-west-won",
    version: "0.1.0",
    updated: "2026-12-10",
    summary:
      "Rodney Stark, a sociologist of religion, argues that the modern world grew out of the West because of ideas and institutions found there, not luck, geography or plunder. He walks from the Greeks and the early church through the medieval centuries, which he says were anything but dark, to capitalism, science and the industrial revolution, and he takes aim at the historians who tell the story differently.",
    whyNow:
      "It is a confident, argumentative book that gives a club plenty to push back on. Whether you finish it convinced or annoyed, it makes you ask what a civilization owes to its beliefs, and what we would lose by forgetting them.",
    setting: { place: "Europe, from ancient Greece to the modern West", time: "About 2,500 years, from the Greeks to the 1900s; published 2014" },
    themes: ["The rise of the West", "Faith and reason", "Freedom and property", "The ‘Dark Ages’ debate", "Capitalism", "Science", "How history is told"],
    kids: {
      ages: "Teens from 16",
      short: "16 and up",
      mode: "A grown-up history book. A strong older teen could read it alongside a parent and argue about it at dinner.",
      notes: ["Blunt about other civilizations and about historians he disagrees with; good material for teaching a teen to weigh an argument."],
    },
    discussion: [
      { title: "To open", questions: ["What did you expect from the title, and did the book deliver it?", "Which chapter or claim did you underline, or argue with out loud?"] },
      {
        title: "The big questions",
        questions: [
          "Stark credits Christianity’s belief in a rational God for the West’s faith in progress and reason. Did he make that case for you?",
          "He says the ‘Dark Ages’ were a time of real invention and growth. Why do you think the label stuck?",
          "How much weight does he give to Europe being split into many competing states, rather than one empire?",
          "Where did he seem most fair to his opponents, and where least fair?",
          "Is ‘the West won’ the right way to frame history, or does it hide something?",
        ],
      },
      {
        title: "Closer to home",
        questions: [
          "Which of the habits he credits (property rights, free inquiry, the rule of law) do you see weakening now, and which are strong?",
          "What would you want your kids to understand about where their freedoms came from?",
        ],
      },
      { title: "Last word", questions: ["Who should read this book, and what should they read next to balance it?"] },
    ],
    further: [{ label: "Find it in a library (WorldCat)", url: "https://search.worldcat.org/search?q=How+the+West+Won+Rodney+Stark", by: "OCLC" }],
    sources: [{ label: "Open Library record", url: "https://openlibrary.org/search?q=How+the+West+Won+Rodney+Stark", by: "Internet Archive" }],
    credits: [CREDIT],
    changelog: [{ version: "0.1.0", date: "2026-12-10", note: "First draft, for Dad Book Club, Provo’s meeting on 12 Dec 2026." }],
  },
  {
    slug: "the-new-dark-ages",
    version: "0.1.0",
    updated: "2026-12-10",
    summary:
      "James Marriott, a columnist and critic, argues that the move from print to screens is undoing the reading revolution that built the modern mind. As reading for pleasure falls and attention fragments, he warns, the habits that print taught (long thought, argument, memory, history) are fading, and a post-literate society is taking shape.",
    whyNow:
      "It is the argument behind Read Upstream, put plainly and backed with data. It is short, it reads fast, and it gives parents a shared language for what they already see at home.",
    setting: { place: "Britain, America and the wider West", time: "From the spread of print in the 1700s to the smartphone era; published 2026" },
    themes: ["Reading and attention", "Screens and the phone-based childhood", "Print culture", "Knowledge and power", "Education", "Kids"],
    kids: {
      ages: "Teens from 15",
      short: "15 and up",
      mode: "Written for adults, but a good book to read alongside a teen who has a phone.",
      notes: [],
    },
    discussion: [
      { title: "To open", questions: ["Which statistic or claim stayed with you?", "Did you read it on paper, on a screen or by ear, and did that change how it landed?"] },
      {
        title: "The big questions",
        questions: [
          "Marriott says complex knowledge like history and science depends on literacy. Do you agree, and what would a post-literate culture lose first?",
          "Is the screen revolution really comparable to the print revolution, only in reverse?",
          "Where is he too gloomy, and where not gloomy enough?",
          "Who gains when a society stops reading?",
        ],
      },
      {
        title: "Closer to home",
        questions: [
          "What has your own reading life looked like over the last ten years?",
          "What is one rule about phones and books you would set, or have set, for your kids?",
          "What would it take for this club to change how our families read?",
        ],
      },
      { title: "Last word", questions: ["Who would you hand this book to, and what should we read next?"] },
    ],
    further: [
      { label: "The essay the book grew from", url: "https://jmarriott.substack.com/p/the-dawn-of-the-post-literate-society-aa1", by: "James Marriott" },
      { label: "Review: Facing a Postliterate Future", url: "https://lareviewofbooks.org/article/new-dark-ages-post-literate-society-james-marriott", by: "Los Angeles Review of Books" },
    ],
    sources: [{ label: "Publisher’s page", url: "https://www.penguinrandomhouse.com/books/829140/the-new-dark-ages-by-james-marriott/", by: "Penguin Random House" }],
    credits: [CREDIT],
    changelog: [{ version: "0.1.0", date: "2026-12-10", note: "First draft, for Dad Book Club, Provo’s record of its first meeting." }],
  },
];
