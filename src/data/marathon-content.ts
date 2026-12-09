// Read-aloud marathon playbook and ways to finish. Content is CC BY 4.0.
// The playbook is book-agnostic: it works for any long text a group reads aloud.

export const PLAYBOOK: { title: string; rules: string[] }[] = [
  {
    title: "The reading",
    rules: [
      "Every word, cover to cover, aloud. No skipping.",
      "One voice at a time, on a rotation. Everyone reads.",
      "Post the done-by times on the wall so the group can pace itself.",
    ],
  },
  {
    title: "Readers",
    rules: [
      "Give the hardest sections to your strongest readers.",
      "Before a hard section, an adult takes a minute to say what to listen for.",
      "One adult stays off the rotation to run food and timing.",
    ],
  },
  {
    title: "Food and breaks",
    rules: [
      "Keep a snack table open all day: water, lemon and honey, lozenges.",
      "Stop for real meals.",
      "Put activity breaks where energy dips, not on the clock: a cold plunge, a brisk walk, a game.",
    ],
  },
  {
    title: "The room",
    rules: [
      "Phones in a bin by the door.",
      "Over twelve hours? Sleep over at the venue, with chaperones.",
      "Same edition for everyone, so readers can hand off mid-page.",
    ],
  },
  {
    title: "The finish",
    rules: ["Save the last half hour for a real close, not a race to the last page."],
  },
];

export type Close = { id: string; name: string; steps: string[]; draft?: boolean };

/**
 * Closing prompts for different traditions. Prompts marked draft have not yet been
 * reviewed by someone from that tradition; corrections are welcome on GitHub.
 */
export const CLOSES: Close[] = [
  {
    id: "lds",
    name: "Latter-day Saint",
    steps: ["Read the closing invitation together (for the Book of Mormon, Moroni 10:3–5).", "Favorite verses and brief testimonies.", "A hymn and a prayer."],
  },
  {
    id: "protestant",
    name: "Protestant",
    draft: true,
    steps: ["Reread the closing verses slowly.", "Each person shares one verse that stayed with them.", "A prayer of thanks and a doxology."],
  },
  {
    id: "catholic",
    name: "Catholic",
    draft: true,
    steps: ["Reread a closing passage, then a minute of silence.", "Each person shares one word or phrase.", "The Our Father and a blessing."],
  },
  {
    id: "orthodox",
    name: "Orthodox",
    draft: true,
    steps: ["Reread the closing passage with the book held up.", "Each person shares a line to carry home.", "A prayer from your parish's tradition."],
  },
  {
    id: "jewish",
    name: "Jewish",
    draft: true,
    steps: [
      "On finishing a book of Torah, say together: Chazak, chazak, v'nitchazek (Be strong, be strong, and let us strengthen one another).",
      "Mark it as a siyum: food and a few words on what was learned.",
    ],
  },
  {
    id: "muslim",
    name: "Muslim",
    draft: true,
    steps: ["Completing the Quran is a khatm: recite the final surahs together.", "Make du'a together for the group and its families.", "Share food and an ayah that stayed with you."],
  },
  {
    id: "literary",
    name: "Secular or literary",
    steps: ["Each person reads aloud the one sentence they'd keep.", "In one sentence: what was it like to hear the whole thing?", "Everyone signs the front of one copy, with the date."],
  },
];
