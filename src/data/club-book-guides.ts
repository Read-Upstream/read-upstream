/**
 * Club guides for books that clubs here are reading right now, written ahead of their meetings.
 * Same rules as src/data/book-guides.ts: original writing, CC BY 4.0, drafted with AI, no quotes from the books
 * (both are in copyright), fixes through "Suggest a change".
 * Books a club added that aren’t on any list (How the West Won) can’t go through scripts/build_guides.py,
 * which only knows books.json, so they live here. Genre fixes for club-added books: CLUB_BOOK_GENRES.
 */
import type { BookGuide } from "@/data/book-guides";

const CREDIT = "Written for Read Upstream from what is widely known about the book. Spot a mistake? Suggest a change.";

/** Genre codes (src/data/book-genres.json) for club-added books whose Open Library subjects mislead. */
export const CLUB_BOOK_GENRES: Record<string, string> = {
  "how-the-west-won": "T",
};

/**
 * Hand-checked facts for club-added books Open Library gets wrong or misses (first publication year, page count of
 * the usual edition, and its ISBN for the cover, or a cover picture when there is no ISBN). Checked against the publisher's page;
 * these win over the lookup.
 */
export const CLUB_BOOK_FACTS: Record<string, { y?: number; pages?: number; isbn?: string; cover?: string }> = {
  "confronting-the-presidents": { y: 2024, pages: 432, isbn: "9781250346414" },
  "made-in-america": { y: 1992, pages: 368, isbn: "9780553562835" },
  "marco-polo-from-venice-to-xanadu": { y: 2007, pages: 464, isbn: "9781400078806" },
  "the-mysterious-case-of-rudolf-diesel": { y: 2023, pages: 384, isbn: "9781982169909" },
  corruptible: { y: 2021, pages: 336, isbn: "9781982154097" },
  "empire-of-the-summer-moon": { y: 2010, pages: 384, isbn: "9781416591061" },
  "the-will-to-change": { y: 2004, pages: 224, isbn: "9780743456081" },
  "cynical-theories": { y: 2020, pages: 352, isbn: "9781634312028" },
  outlive: { y: 2023, pages: 496, isbn: "9780593236598" },
  // A five-part podcast series (2012–13), not a printed book: no ISBN or page count. Cover from the publisher's page.
  "wrath-of-the-khans": { y: 2012, cover: "https://www.dancarlin.com/wp-content/uploads/2024/04/HardcoreHistory-Khans-Series-Dan-Carlin.jpg" },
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
    changelog: [{ version: "0.1.0", date: "2026-12-10", note: "First draft, for Dad Book Club’s meeting in Provo on 12 Dec 2026." }],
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
    changelog: [{ version: "0.1.0", date: "2026-12-10", note: "First draft, for Dad Book Club’s record of its first meeting in Provo." }],
  },
  {
    slug: "the-anxious-generation",
    version: "0.1.0",
    updated: "2026-12-10",
    summary:
      "Jonathan Haidt, a social psychologist, argues that between about 2010 and 2015 childhood moved from play-based to phone-based, and that this ‘great rewiring’ set off a sharp rise in anxiety, depression and self-harm among teens, girls most of all. He names four harms (lost time with friends, lost sleep, broken attention and addiction), says we overprotect kids in the real world while underprotecting them online, and proposes four shared norms to turn it around.",
    whyNow:
      "It is the book that started the phone-free school movement, and most parents have heard its claims secondhand. Reading it together lets a club weigh the evidence for itself, argue about the critics, and decide what, if anything, to change at home.",
    setting: { place: "The United States, Britain and other wealthy countries", time: "Mostly the 1990s to the 2020s; published 2024" },
    themes: ["Screens and the phone-based childhood", "Teen mental health", "Free play and independence", "Social media", "Parenting", "Collective action"],
    kids: {
      ages: "Teens from 13",
      short: "13 and up",
      mode: "Written for parents, but clear enough for a teen to read too. Reading it with your teen, rather than at them, makes for a better conversation.",
      notes: ["Discusses depression, self-harm and suicide rates among teens."],
    },
    discussion: [
      { title: "To open", questions: ["Did the book describe the childhood you see in your own house?", "Which chart or claim stayed with you?"] },
      {
        title: "The big questions",
        questions: [
          "Haidt’s four norms are no smartphones before high school, no social media before 16, phone-free schools, and far more independence and free play. Which is hardest, and why?",
          "Critics say the data shows a link, not that phones are the cause. Did Haidt make the causal case for you?",
          "Is the loss of free play just as important as the arrival of the phone, or is that the part people skip?",
          "Why does he think these problems can only be fixed by parents acting together, not one family at a time?",
          "Where do boys and girls fare differently in his account, and does that match what you see?",
        ],
      },
      {
        title: "Closer to home",
        questions: [
          "What is one freedom you had as a kid that your kids don’t have?",
          "If two or three families here agreed on one phone rule, what would it be?",
        ],
      },
      { title: "Last word", questions: ["What would you tell a parent who hasn’t read it, and what should they read next?"] },
    ],
    further: [
      { label: "The Anxious Generation movement", url: "https://www.anxiousgeneration.com/", by: "Jonathan Haidt" },
      { label: "Find it in a library (WorldCat)", url: "https://search.worldcat.org/search?q=The+Anxious+Generation+Jonathan+Haidt", by: "OCLC" },
    ],
    sources: [{ label: "Publisher’s page", url: "https://www.penguinrandomhouse.com/books/729231/the-anxious-generation-by-jonathan-haidt/9780593655030", by: "Penguin Random House" }],
    credits: [CREDIT],
    changelog: [{ version: "0.1.0", date: "2026-12-10", note: "First draft, for 21st Century Parenting Book Club’s March 2027 session." }],
  },
  {
    slug: "10-to-25",
    version: "0.1.0",
    updated: "2026-12-10",
    summary:
      "David Yeager, a developmental psychologist at the University of Texas at Austin, sets out the science of motivating people between 10 and 25. Young people at this age crave status and respect, he argues, and adults tend to fail them in one of two ways: the enforcer, with high standards and little support, or the protector, with lots of support and low standards. He makes the case for a third way, the mentor mindset, which holds young people to high standards and gives them the support to meet them.",
    whyNow:
      "It is a hopeful, practical book about the years most parents dread. Where many books on teens focus on what is going wrong, this one is about what adults can do differently in the next conversation, which makes it a good follow-up to The Anxious Generation.",
    setting: { place: "Homes, schools, workplaces and labs, mostly in the United States", time: "Present day; published 2024" },
    themes: ["Motivation", "Adolescence", "Parenting", "Mentoring", "Respect and status", "Stress", "Purpose"],
    kids: {
      ages: "Adults",
      short: "Adults",
      mode: "A book for parents, teachers, coaches and managers. Older teens could get something from it too, especially about stress.",
      notes: [],
    },
    discussion: [
      { title: "To open", questions: ["Are you more of an enforcer or a protector by default?", "Which story from the book have you already retold to someone?"] },
      {
        title: "The big questions",
        questions: [
          "Yeager says young people’s need for status and respect is a feature, not a flaw. How does that change how you read a teenager’s behavior?",
          "The mentor mindset asks for high standards and high support at the same time. What does that look like on a hard day?",
          "He offers practices such as being transparent, asking questions instead of telling, reframing stress and connecting work to purpose. Which one would make the biggest difference in your home?",
          "Does his view of adolescence fit with Haidt’s, or pull against it?",
        ],
      },
      {
        title: "Closer to home",
        questions: [
          "Who was a mentor to you between 10 and 25, and what did they do?",
          "What is one standard you’d like to raise for your kids, and what support would go with it?",
        ],
      },
      { title: "Last word", questions: ["Who in your life should read this book: a parent, a teacher, a boss?"] },
    ],
    further: [{ label: "Find it in a library (WorldCat)", url: "https://search.worldcat.org/search?q=10+to+25+David+Yeager", by: "OCLC" }],
    sources: [{ label: "Publisher’s page", url: "https://www.simonandschuster.com/books/10-to-25/David-Yeager/9781668023884", by: "Simon & Schuster" }],
    credits: [CREDIT],
    changelog: [{ version: "0.1.0", date: "2026-12-10", note: "First draft, for 21st Century Parenting Book Club’s April 2027 session." }],
  },
];
