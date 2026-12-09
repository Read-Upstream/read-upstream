// Read-aloud marathon playbook and ways to finish. Content is CC BY 4.0.
// The playbook is book-agnostic: it works for any long text a group reads aloud.

export const PLAYBOOK: { title: string; rules: string[] }[] = [
  {
    title: "The reading",
    rules: [
      "Read the whole book, cover to cover. No skipping, no summaries, no silent reading.",
      "One voice at a time, on a rotation. Everyone in the room reads some of it, even if it's only a few verses.",
      "Post the plan on the wall, chunk by chunk, with a “done by” time for each. The group can see how it's doing and pace itself.",
    ],
  },
  {
    title: "Readers",
    rules: [
      "Give the slow, dense sections to your strongest readers ahead of time. The role sheet does this for you.",
      "Before a known hard section, an adult gives a setup of a minute or less: who is speaking, and what to listen for. Listeners who know what's coming don't check out.",
      "One adult stays off the reading rotation at all times to run food, timing and anything that comes up.",
    ],
  },
  {
    title: "Food and breaks",
    rules: [
      "Keep a snack station open the whole time instead of scheduling snack breaks, which break the flow. Water, warm lemon and honey, and throat lozenges help voices last.",
      "Stop for real meals. Don't try to read through them.",
      "Place activity breaks where energy dips, not on the clock: a cold plunge, a half-hour brisk walk, a quick game. The setup notes mark good spots.",
    ],
  },
  {
    title: "The room",
    rules: [
      "Phones go in a bin by the door.",
      "For anything over about twelve hours, plan a supervised sleepover at the venue. Driving home and back eats the schedule.",
      "Comfortable seats, good light, and copies of the same edition so readers can hand off mid-chapter.",
    ],
  },
  {
    title: "The finish",
    rules: [
      "Save time at the end for a proper close rather than racing the last page. Thirty minutes is about right.",
      "End the way your group would want to: a reading, a prayer, a few words from each person. See the ways to finish below.",
    ],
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
    steps: [
      "Read the book's closing invitation together. For the Book of Mormon, that is Moroni 10:3–5.",
      "Invite anyone who wishes to share a favorite verse from the reading and a brief testimony.",
      "Close with a hymn and a prayer of thanks.",
    ],
  },
  {
    id: "protestant",
    name: "Protestant",
    draft: true,
    steps: [
      "Read the closing verses of the book aloud, slowly, one more time.",
      "Go around the room: one verse that stayed with you, and why, in a sentence or two.",
      "Close with a prayer of thanks and a hymn or doxology the group knows.",
    ],
  },
  {
    id: "catholic",
    name: "Catholic",
    draft: true,
    steps: [
      "Reread a short passage from the end of the reading, then keep a minute of silence.",
      "Invite each person to share one word or phrase that stood out to them.",
      "Close with the Our Father and a closing prayer or blessing.",
    ],
  },
  {
    id: "orthodox",
    name: "Orthodox",
    draft: true,
    steps: [
      "Reread the closing passage with the book held up and visible to all.",
      "Invite each person to share a line they will carry with them.",
      "Close with a prayer from your parish's tradition, such as the Lord's Prayer.",
    ],
  },
  {
    id: "jewish",
    name: "Jewish",
    draft: true,
    steps: [
      "When a book of Torah is finished, the reader and listeners say together: Chazak, chazak, v'nitchazek (Be strong, be strong, and let us strengthen one another).",
      "Mark the finish as a siyum, a small celebration of completing a text, with food and a few words about what was learned.",
      "Invite each person to share one verse or teaching to take home.",
    ],
  },
  {
    id: "muslim",
    name: "Muslim",
    draft: true,
    steps: [
      "Completing the Quran is a khatm. Recite the final surahs together.",
      "Make du'a together for the group and its families, as is customary at a khatm.",
      "Share food and invite each person to share an ayah that stayed with them.",
    ],
  },
  {
    id: "literary",
    name: "Secular or literary",
    steps: [
      "Each person reads aloud the one sentence from the whole book they'd keep.",
      "Go around again: in one sentence, what was it like to hear the whole thing in one go?",
      "Write the date and everyone's first names in the front of a copy of the book.",
    ],
  },
];
