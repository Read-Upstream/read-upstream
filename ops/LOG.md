# Log

Newest first. One line per change that visitors can see, plus setup milestones.

- 2026-12-08: Supabase connected to Vercel (Jordan). This deploy applies database migrations 0001 to 0003.
- 2026-12-08: Anyone can start a club at /start (Adults, Dads, Moms, Kids, Kids & family; kids clubs need a parent). A 5-step setup follows (name and place, night, book criteria, first book, share). Organizer tools at /c/[slug]/organize via a private organizer link: invite link, meetings and books, record link with QR code, club details. Chapter pages gain add-to-calendar, invite, and a shelf of books read. Database migrations now apply themselves on production deploys (scripts/migrate.mjs).
- 2026-12-08: Homepage reworked: fish-and-current band no longer clips, "Find a club near me" removed, all four free tools shown in full, new "Why it matters" section with sourced quotes and stats from The New Dark Ages. Fixed Alice's author (Lewis Carroll).
- 2026-12-07: Site code moved from Jordan's Mac into GitHub (chapter pages, meeting records, interest sign-up, book lists, final book-and-fish icon). Added `checks` CI, `ops/land.sh` and these ops files.
