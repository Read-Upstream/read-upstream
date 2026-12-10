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
  /** The organizers of this club are the site's editors: book page suggestions are emailed to them. */
  editorsClub: "read-upstream-parents",
  supporters: [
    {
      name: "Patrol Family",
      role: "Founding supporter",
      url: "https://patrolfamily.com",
      host: "patrolfamily.com",
      blurb: "A free parenting system for raising high-agency kids.",
    },
  ],
};

/**
 * Clubs every Read Upstream account is invited to (Jordan, 10 Dec): their next meeting shows on
 * everyone's My Events, and answering "I'm coming" or "Maybe" joins the club.
 */
export const OPEN_CLUBS: readonly string[] = ["read-upstream-parents"];
