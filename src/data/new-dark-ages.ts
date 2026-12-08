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
  text: "If the reading revolution represented the greatest transfer of knowledge to ordinary men and women in history, the screen revolution represents the greatest theft of knowledge from ordinary people in history.",
  source: "essay" as SourceKey,
};

export const STATS: { figure: string; body: string; source: SourceKey }[] = [
  {
    figure: "28% → 16%",
    body: "Share of Americans who read for pleasure on an average day, 2004 to 2023. A drop of more than 40% in twenty years.",
    source: "atus",
  },
  {
    figure: "35% → 17%",
    body: "Share of 13-year-olds who read for fun almost every day, 1984 to 2020. Those who never or hardly ever do rose from 8% to 29%.",
    source: "naep",
  },
  {
    figure: "7 hours",
    body: "Time the average person now spends staring at a screen each day, Marriott writes. For Gen Z, nine.",
    source: "essay",
  },
];

export const QUOTES: { text: string; source: SourceKey }[] = [
  {
    text: "[C]omplex and elaborate forms of knowledge like history, philosophy and science are not inevitable parts of human culture. Rather, they depend on literacy.",
    source: "larb",
  },
  {
    text: "[T]o discover the things that really enrich us we have to pay attention.",
    source: "larb",
  },
  {
    text: "As reading fades, I believe that we may find ourselves facing a post-literate future that resembles the pre-literate past.",
    source: "larb",
  },
];

/** The book's argument, in our words. */
export const POINTS = [
  "Reading built the habits of mind we take for granted: following a long argument, weighing evidence, holding a thought for more than a minute.",
  "Screens pull the other way. They are fast, emotional and built to keep you scrolling, and they are taking the hours that used to go to books.",
  "Those habits aren’t inherited. Each generation has to learn them by reading, and fewer kids are.",
];
