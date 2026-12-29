/**
 * Raise a reading family (Jordan, 11 Dec): a parent picks a family app and sets up there. Kids' names, ages and reading
 * stay with that app; Read Upstream never holds them.
 *
 * An app gets on the list by meeting FAMILY_APP_STANDARD (shown at /developers/family-apps; how to apply is in
 * docs/family-apps.md). While the list is empty, the homepage button, the menu entry and /family are all switched off, so
 * nobody is sent to an empty page. Adding the first app here switches them on. No database or settings are involved.
 */
export type FamilyApp = {
  /** Lowercase letters, digits and dashes. */
  id: string;
  name: string;
  /** Who makes it and is accountable for what it holds. */
  maker: string;
  /** One or two plain sentences. */
  blurb: string;
  /** What a family pays, such as "Free" or "$5 a month". */
  cost: string;
  /** Where a new family sets up. A plain https link: Read Upstream adds nothing about the parent to it. */
  setupUrl: string;
  privacyUrl: string;
  /** Any money, ownership or people shared with Read Upstream or its foundation. "None" if there are none. */
  ties: string;
};

const LISTED: readonly FamilyApp[] = [];

/** Made-up apps, so the page can be looked at before a real one is listed. Never shown on the live site (next.config.ts). */
const SAMPLES: readonly FamilyApp[] = [
  {
    id: "sample-one",
    name: "Sample App One",
    maker: "Example Company",
    blurb: "A made-up app that stands in for a real one on test copies of this site.",
    cost: "Free",
    setupUrl: "https://example.com/setup",
    privacyUrl: "https://example.com/privacy",
    ties: "None",
  },
  {
    id: "sample-two",
    name: "Sample App Two",
    maker: "Another Example Company",
    blurb: "A second made-up app, to show how the list looks with more than one.",
    cost: "$5 a month",
    setupUrl: "https://example.org/setup",
    privacyUrl: "https://example.org/privacy",
    ties: "Its maker gives money to Read Upstream",
  },
];

export const SHOWING_SAMPLES = LISTED.length === 0 && process.env.FAMILY_APP_SAMPLES === "1";

export const FAMILY_APPS: readonly FamilyApp[] = SHOWING_SAMPLES ? SAMPLES : LISTED;

/** Whether the homepage button, the menu entry and /family show. */
export const HAS_FAMILY_APPS = FAMILY_APPS.length > 0;

/** What every listed app must do. Changing one of these changes what listed apps have agreed to, so tell them first. */
export const FAMILY_APP_STANDARD: readonly { title: string; body: string }[] = [
  {
    title: "It takes responsibility for kids’ data",
    body: "A parent sets up the account and gives verified consent before the app keeps anything about a kid under 13. Its public privacy policy follows COPPA, the US law on kids’ privacy, and says how a parent can see and delete what it holds.",
  },
  {
    title: "It never sends anything about a kid to Read Upstream",
    body: "No names, ages or reading. When it looks up a book here, it sends only the book: a title, an author or an ISBN. It may add to a parent’s own read-aloud log if the parent approves: the book, the day and the minutes, and nothing about kids, not even how many listened.",
  },
  {
    title: "It connects the way any app can",
    body: "If it links to a parent’s Read Upstream account, it uses the public sign-in and API, asks only for what it needs, and stops when the parent disconnects. A parent can use it without linking.",
  },
  {
    title: "Families can take their reading history with them",
    body: "A parent can download every family member’s reading history as a file, at no charge.",
  },
  {
    title: "It’s open about money and ties",
    body: "Its listing says who makes it, what it costs, and any ties to Read Upstream or the people who run it.",
  },
];
