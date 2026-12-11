/** The parts of a book page a reader can suggest a change to. */
export const SUGGEST_SECTIONS = ["Summary", "Discussion questions", "Notes for kids", "Facts, lists or awards", "Cover", "Something else"] as const;

/** What a reader can tell us from any other page. */
export const FEEDBACK_SECTIONS = ["Something isn’t working", "An idea", "A question", "Something else"] as const;
