/**
 * The case for reading, from James Marriott's The New Dark Ages (2026) and the sources behind it.
 * Every quote is verbatim from the source named next to it. Keep it that way: if you change a quote,
 * check it against the source first.
 */

export const BOOK = {
  title: "The New Dark Ages",
  subtitle: "The Death of Reading and the Dawn of the Post-Literate Society",
  author: "James Marriott",
  year: 2026,
  url: "https://www.penguinrandomhouse.com/books/829140/the-new-dark-ages-by-james-marriott/",
  cover: "https://images1.penguinrandomhouse.com/cover/9780385552943",
};

export const SOURCES = {
  larb: {
    label: "Michael O’Donnell, “Facing a Postliterate Future,” Los Angeles Review of Books (2026), quoting the book",
    url: "https://lareviewofbooks.org/article/new-dark-ages-post-literate-society-james-marriott",
  },
  essay: {
    label: "James Marriott, “The dawn of the post-literate society,” Cultural Capital, 19 Sep 2025, the essay the book grew from",
    url: "https://jmarriott.substack.com/p/the-dawn-of-the-post-literate-society-aa1",
  },
  atus: {
    label: "Bone & Sonke, iScience (2025), from the American Time Use Survey; summary by UCL",
    url: "https://www.ucl.ac.uk/news/2025/aug/proportion-americans-reading-pleasure-fell-40-over-20-years",
  },
  naep: {
    label: "Pew Research Center (2021), from the NAEP long-term trend survey",
    url: "https://www.pewresearch.org/short-reads/2021/11/12/among-many-u-s-children-reading-for-fun-has-become-less-common-federal-data-shows/",
  },
};

export type SourceKey = keyof typeof SOURCES;

export const LEAD_QUOTE = {
  // "[of the 1700s]" is our insertion, in brackets, for context: Marriott's reading revolution is the 1700s
  // spread of books and mass reading in Europe.
  before: "If the reading revolution ",
  insert: "[of the 1700s]",
  after:
    " represented the greatest transfer of knowledge to ordinary men and women in history, the screen revolution represents the greatest theft of knowledge from ordinary people in history.",
  source: "essay" as SourceKey,
};

/** The homepage lays these out as a 2x2 grid: columns are screen time and reading time, rows everyone and young people. */
export const STATS: { figure: string; body: string; source: SourceKey; highlight?: boolean; icon: "phone" | "clock" | "book" | "kid"; col: "screen" | "reading"; row: "everyone" | "kids" }[] = [
  {
    figure: "7 hours",
    body: "A day on screens, for the average person.",
    source: "essay",
    icon: "phone",
    col: "screen",
    row: "everyone",
  },
  {
    figure: "9 hours",
    body: "A day on screens, on average, for Gen Z.",
    source: "essay",
    highlight: true,
    icon: "clock",
    col: "screen",
    row: "kids",
  },
  {
    figure: "28% \u2192 16%",
    body: "Americans who read for pleasure on an average day, 2004 to 2023.",
    source: "atus",
    icon: "book",
    col: "reading",
    row: "everyone",
  },
  {
    figure: "35% \u2192 17%",
    body: "13-year-olds who read for fun almost every day, 1984 to 2020.",
    source: "naep",
    icon: "kid",
    col: "reading",
    row: "kids",
  },
];

export const BOOK_QUOTE = {
  text: "[C]omplex and elaborate forms of knowledge like history, philosophy and science are not inevitable parts of human culture. Rather, they depend on literacy.",
  source: "larb" as SourceKey,
};

/** A third point, on a different aspect: what losing reading does to how well we think. Verbatim from the essay. */
export const COGNITION_QUOTE = {
  text: "The collapse of reading is driving declines in various measures of cognitive ability.",
  source: "essay" as SourceKey,
};
