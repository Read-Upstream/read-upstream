# Log

Newest first. One line per change that visitors can see, plus setup milestones.

- 2026-12-08: Homepage round 3: no arrows or water behind the hero text, quotes side by side under "From The New Dark Ages: Post-Literate Society", "Why start a book club" as three large illustrated points, mission as a one-line title, icon cards for every step of starting a club and of a meeting, book club page preview (section 3), video re-cut with a male voiceover (82 s), "book club" instead of "chapter" and no night/evening wording.
- 2026-12-08: Homepage round 2: diagonal hero (salmon swimming up against a down-left current), four stat cards (Gen Z highlighted) above a trimmed quote block, "Why start a book club" section, custom engraved icons and current dividers, horizontal book rows with natural-shape covers, a 38-second "how a club works" video, CTAs now "Start a book club with your community" pointing at /start.
- 2026-12-08: Member accounts (email and password, 18+), My book clubs page, join by invite link or QR code, organizer setting for who can invite and a reset-link button, member list with roles, members propose books and organizers make one the next book in a tap, organizers sign in instead of needing the private link, and add-to-home-screen steps (/home-screen) for iPhone and Android.
- 2026-12-08: Supabase connected to Vercel (Jordan). This deploy applies database migrations 0001 to 0003.
- 2026-12-08: Anyone can start a club at /start (Adults, Dads, Moms, Kids, Kids & family; kids clubs need a parent). A 5-step setup follows (name and place, night, book criteria, first book, share). Organizer tools at /c/[slug]/organize via a private organizer link: invite link, meetings and books, record link with QR code, club details. Chapter pages gain add-to-calendar, invite, and a shelf of books read. Database migrations now apply themselves on production deploys (scripts/migrate.mjs).
- 2026-12-08: Homepage reworked: fish-and-current band no longer clips, "Find a club near me" removed, all four free tools shown in full, new "Why it matters" section with sourced quotes and stats from The New Dark Ages. Fixed Alice's author (Lewis Carroll).
- 2026-12-07: Site code moved from Jordan's Mac into GitHub (chapter pages, meeting records, interest sign-up, book lists, final book-and-fish icon). Added `checks` CI, `ops/land.sh` and these ops files.

## 2026-12-08 · Homepage round 4 (PR 5)
- Book rows: covers all one size and bottom-aligned; title and author share two lines, cut with "..." after that. Rows scroll edge to edge of the screen while the first book lines up with the text.
- Kids row removed; added the 21st Century Parenting Foundation "Books on the Trends Facing Kids" row (65 books, screens first, topic under each) below the grown-ups row.
- Tool 4 now has a tap-through phone demo of the meeting record (src/components/RecordDemo.tsx): sample data, nothing saved.
