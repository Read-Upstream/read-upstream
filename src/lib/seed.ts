// Seed data for the first chapter. Used by the local dev store; the same rows
// are in supabase/migrations/0002_seed_provo.sql for production.

export const PROVO = {
  id: "8b0c6a0e-4f6e-4d3a-9a51-2f1f6c1d0a01",
  slug: "provo-dad-book-club",
  name: "Dad Book Club",
  audience: "dads" as const,
  town: "Provo, Utah",
  ages: null as string | null,
  about: null as string | null,
  founded: null as string | null,
  virtual: false,
  open_signup: false,
  open_join: false,
  time_format: "12h" as const,
  time_zone: null as string | null,
  place: "Startup Building, Provo, Utah",
  schedule: "Saturdays at 8 PM, about once a month",
  meeting_time: "8 PM",
  criteria: [
    "On Audible, 5 to 18 hours long",
    "Fiction welcome",
    "Ties back to fatherhood or manhood",
    "No how-to or productivity self-help",
    "Partisan books welcome if they are the most rigorous of their kind, with balance across camps",
  ],
  format: [
    "Each of us in turn rates the book from 1 to 5 and makes his own points while the others chime in",
    "Go round until everyone is done",
    "Together we pick the next book and date, no vote",
    "Fill in the record before we leave",
  ],
  // Local development only. Production keys are set in Supabase, never in the repo.
  record_key: "dev-provo-key",
  // sha256("dev-provo-organizer"): open /c/provo-dad-book-club/organize (or the old /c/provo-dads/organize, which redirects)?k=dev-provo-organizer locally.
  organizer_key_hash: "b0a4703f6b4aed92cc93d1cc8e72fabdff752eee531c3b4151e93fda17909f1a",
  setup_done: true,
  // Town-level pin for the homepage map (migration 0017 sets the same in production).
  lat: 40.2338,
  lng: -111.6585,
  invite_code: "devprovo",
  who_can_invite: "organizers" as const,
};

export const SEED_CHAPTERS = [PROVO];

/** The Provo club's old address, as migration 0050 records it in production. */
export const SEED_ADDRESS_HISTORY = [{ old_slug: "provo-dads", chapter_id: PROVO.id }];

export const SEED_MEETINGS = [
  {
    chapter_id: PROVO.id,
    number: 1,
    date: "2026-11-21",
    book_title: "The New Dark Ages",
    book_author: "James Marriott",
    book_cover_url: null as string | null,
  },
  {
    chapter_id: PROVO.id,
    number: 2,
    date: "2026-12-12",
    book_title: "How the West Won",
    book_author: "Rodney Stark",
    book_cover_url: "https://covers.openlibrary.org/b/id/7279432-M.jpg" as string | null,
  },
  {
    chapter_id: PROVO.id,
    number: 3,
    date: "2027-01-02",
    book_title: null as string | null,
    book_author: null as string | null,
    book_cover_url: null as string | null,
  },
];
