export const SITE = {
  name: "Read Upstream",
  url: "https://readupstream.org",
  repo: "https://github.com/Read-Upstream/read-upstream",
  foundation: "21st Century Parenting Foundation",
  mission:
    "Everything a book club needs, free forever: good books, a simple format, and a record of what you read together.",
  vision:
    "Screen addiction is a powerful current, and it’s carrying a whole generation away from reading. Kids who read deeply learn to think for themselves, and no one shapes a kid’s reading more than their parents. So put the phone down and pick up a book, alongside families who want the same. Read upstream.",
  timeZone: "America/Denver",
  /** Where privacy questions and delete requests go (the /privacy page). The mailbox must exist before this is linked. */
  privacyEmail: "privacy@readupstream.org",
  /** The organizers of this club are the site's editors: book page suggestions are emailed to them. */
  editorsClub: "virtual-21st-century-parenting-book-club",
  /** The name ends in "!", so a sentence that ends with it takes no period (Jordan, 30 Dec). */
  supporters: [
    {
      name: "Kapow!",
      role: "Founding supporter",
      url: "https://kapowfamily.com",
      host: "kapowfamily.com",
      blurb: "A family app where crews beat their villains and build their powers.",
    },
  ],
};

/**
 * Clubs every Read Upstream account is invited to (Jordan, 10 Dec): their next meeting shows on
 * everyone's My Events, and answering "I'm coming" or "Maybe" joins the club.
 */
export const OPEN_CLUBS: readonly string[] = ["virtual-21st-century-parenting-book-club"];

/**
 * Clubs whose web address the code above names, so Edit club doesn't let it change (it would quietly switch these
 * features off). Change the address here and in a migration together.
 */
export const FIXED_ADDRESS_CLUBS: readonly string[] = [SITE.editorsClub, ...OPEN_CLUBS];

/**
 * Apps that integrate with Read Upstream, listed on My Events (Jordan, 10 Dec). `id` matches
 * CONNECTED_APP_ID when the app's one-way sync is switched on; until then it shows as coming soon.
 */
export const INTEGRATED_APPS = [
  {
    id: "kapow",
    name: "Kapow!",
    url: "https://kapowfamily.com",
    blurb: "A family app where crews beat their villains and build their powers.",
    sees: "your clubs, the books you finish, and the meetings you go to or host",
    /** Why connect, in plain words. Shown as fish bullets on My Events. */
    benefits: [
      "Your book club meetings show up in Kapow!, next to the rest of your family's week.",
      "Books you finish are logged there for you, with no typing anything twice.",
      "The meetings you go to or host are recorded there too, so your family keeps one record.",
      "You choose what's shared, club by club, and you can disconnect any time.",
    ],
  },
] as const;
