# Log

Newest first. One line per change that visitors can see, plus setup milestones.

- 2026-12-30: The Kapow card in My Account › Settings → Connected apps shows Kapow's current logo, flat black lettering on yellow, and the title "Kapow!" (Jordan, 30 Dec).
- 2026-12-28: Raise a reading family is built and switched off until a family app is listed (Jordan, 11 Dec). A parent will tap the button on the homepage, pick a family app on /family and set up there; kids' names, ages and reading stay with that app. The standard every family app must meet is at /developers/family-apps, and how to apply is in docs/family-apps.md. Adding the first app to src/lib/family-apps.ts switches on the button, the menu entry and the page.
- 2026-12-28: A meeting link shared by a member now shows the day and time in its preview, in the title and on the picture (Jordan, 28 Dec). The meeting page has a Share meeting button, and the address in a member's browser is the same link. The plain meeting address still previews with only the month, and kids' and family clubs are unchanged.
- 2026-12-23: Kids' and family clubs start with where and when they meet hidden (Jordan, 22 Dec). Visitors see no city, no pin on the map and no date for coming meetings on the club page, invite page, Book Clubs, homepage, book pages, link previews or the open API; members see everything as before. An organizer can show the city and months with a switch in Edit club. New kids' and family clubs get a web address without the city.
- 2026-12-22: The founding supporter is now Kapow (kapowfamily.com): the footer, the homepage mission section, the privacy page's example of a connected app, and the card in My Account › Settings → Connected apps, which stays on "Coming soon". The steps for the old one-app link are marked as replaced.
- 2026-12-22: Read-a-thon invites show how many kids are coming, not their first names, and the RSVP form asks only for the number. Names families already gave no longer show on any invite or on the organizer's page; they are still stored until Jordan decides whether to delete them. Connected apps get the count too, never names.
- 2026-12-22: The open API and the "Download our record" file now show visitors only the month of each meeting, like the club pages (Jordan, 10 Dec). The API's public club data also leaves out the schedule and start time. Members still get exact dates in the download, and in apps they connect.
- 2026-12-14: Spin the wheel, a new way for a club to pick its next book. Members at the meeting who haven't picked yet this time around go on the wheel; an organizer spins it on the book pick page, and whoever it lands on chooses the next book, set straight away. Once every member has had a turn, everyone goes back on. Clubs can also say on their club page that people should come even if they didn't finish the book, and that spoilers are allowed (Edit club). Migration 0051.
- 2026-12-12: My Account loads faster. My Book Clubs, Events, My Reviews and Organizer load every club you're in together (three database rounds however many clubs) instead of a string of queries per club, and Settings no longer waits on a connected app's sync before showing (it runs after the page is sent).
- 2026-12-12: Books lists its books by genre: a shelf of the six most-listed books in each of the 12 genres, each with a See all that turns that genre's filter on. The "With a club guide" and "On the most lists" sections and the Club guide filter are gone, since every book now has a club guide.
- 2026-12-12: Book covers load from Read Upstream's own cache (/cover) instead of straight from Open Library, which took up to 7 seconds for the homepage's covers even from a fast server. Each cover is fetched from Open Library once and then served from Vercel for a year. A new page-budget check times every main page and every cover on Books and the homepage after each deploy and every 30 minutes, and fails when anything takes over 3 seconds (Jordan: every page under 3 seconds).
- 2026-12-12: The site's server now runs in Cleveland (Vercel cle1), next to the Supabase database in Ohio (us-east-2), instead of Washington DC, so every page that reads the database waits less for each lookup.
- 2026-12-12: Faster clicks, round two. Club and meeting pages ask the database in two rounds instead of up to nine queries one after another, and load the club once per visit instead of twice. A click from a club to a meeting (or between Books, Lists, read-a-thon or club pages) shows the loading bar and page outline at once instead of nothing. The 150 most-listed book pages are built ahead with each deploy, and every book page reads the clubs' records from a one-minute shared cache instead of the database on its first visit.
- 2026-12-11: Books shows its cover grids again (With a club guide, On the most lists); searching or filtering shows the matching books as the same cover tiles. Books and Lists lose their intro paragraphs and divider lines, and the Lists count sits at the right of the list dropdowns.
- 2026-12-11: Books has a sub-menu like My Account (Books, Lists), and Lists is gone from the header. Books is now the place to search and filter: All/Adults/Kids, title and author search, Genre, Fiction or not, Era, From, Length, Free to read and a new Club guide filter, over every book ranked by how many lists name it. Lists is only about choosing the lists you trust (no search or filters). In both sub-menus the tabs sit at the right and My Account's initials and name at the left.
- 2026-12-10: Read-a-thon invites always show the book cover (on the page and in the link preview when shared), with a smaller title. /read-a-thons demo: step 1 is now the book page and wall chart (no repeat of the invite form's fields), and the seasonal example's date options are the Saturdays before the holiday, never after. Homepage step 5 record demo uses the online club.
- 2026-12-10: Shared pages stay organic. A new club shows on What clubs are reading, the homepage, the public API and the catalog only after its first meeting here that 3 or more people finished and rated; clubs from before today are unchanged. Its own page always shows what it chooses. A title from a newer club gets a catalog book page only once Open Library knows the book. Organizers and the Bring your club FAQ say so. Migration 0034.
- 2026-12-10: Read-a-thons page: a "How it works" section shows an organizer's four steps (plan the day, make the invite, share one link, get the headcount and set the date), each in a demo phone running the real app with example answers. The "time a chunk" pace stopwatch is gone.
- 2026-12-10: Homepage phones: both demo phones (club page, meeting record) are now one design-system component (DemoPhone), the same size, showing the real club page and the real record form inside, so they keep up with the app. Their contents can be scrolled but not tapped or typed in.
- 2026-12-10: Faster clicks. The homepage, /clubs, /lists and /books are built ahead and served from Vercel's cache (refreshed at most once a minute) instead of being rebuilt on every visit, and every click now shows a loading bar and page outline at once while the next page arrives.
- 2026-12-10: Homepage: read-a-thons get a full-width band like "Start a book club", both with the current running to the top-right corner; the Sources list is gone (each [n] now opens its source); no Provo link in the footer.
- 2026-12-10: /clubs: each club lists its planned books and a planned count (21st Century Parenting shows its March and April books); "Clubs loved these" is the full-width book row, with ratings averaged across clubs and "N clubs" listing every club on hover. The book row is now a documented design-system component. "Design system" is gone from the footer.
- 2026-12-10: Homepage clubs section simplified: the map on top (online clubs as a pin on a computer beside it, reading marathons as dots), then a table of clubs (who it is for, where, since when, what it mostly reads), a collapsed Reading marathons list, and Sign up only for clubs with open sign-up.
- 2026-12-10: Category tags. All 1,690 catalog books carry 1 to 3 of 43 specific tags (Military history, Picture books, Parenting and so on), plus the books clubs have read. The homepage clubs list shows each club's audience icon and tag (Dads for Bentonville and Provo, Parents for 21st Century Parenting) and its top 3 tags from its lineup. The stats ribbon now counts scheduled clubs that haven't started yet. Migration 0025.
- 2026-12-10: Book catalog (/lists) filters: genre, fiction or not, era, where it is from (country of origin from Wikidata), length (pages), and "Free to read" (US public domain), each with live counts and a Clear filters link. The catalog now grows on its own: every book a club records, pastes into its history or proposes joins a new "Read Upstream clubs" list; books not on any best-book list get their own page (/books/[slug]) with club ratings and copies, and Open Library facts (year, pages, cover, genre guess) are filled in the background (migration 0014, daily cron).
- 2026-12-09: Clubs that already meet can say "no set day or time" (schedule shows just "About once a month") and skip the next-meeting date during setup. Club shelves show the newest book first. Man Book Club's "since" is February 2018. "Cheap Sex" no longer appears in the homepage trends row (still on /lists).
- 2026-12-09: Bring your club: /bring page ("Your club isn't the only one reading upstream", club and marathon tool showcase, FAQ); /start asks new or existing club; existing clubs keep their name and "Meeting since" month, paste in past books (spreadsheet, CSV or plain lines, with optional dates and club ratings, numbered from their real meeting count), set the next meeting and get a ready-to-paste invite message. New "What clubs are reading" page (/clubs) with an organizer opt-out, "Download our record" CSV on every club page, half-star club ratings, CTAs on the homepage and footer. Migration 0006.
- 2026-12-08: Homepage round 3: no arrows or water behind the hero text, quotes side by side under "From The New Dark Ages: Post-Literate Society", "Why start a book club" as three large illustrated points, mission as a one-line title, icon cards for every step of starting a club and of a meeting, book club page preview (section 3), video re-cut with a male voiceover (82 s), "book club" instead of "chapter" and no night/evening wording.
- 2026-12-08: Homepage round 2: diagonal hero (salmon swimming up against a down-left current), four stat cards (Gen Z highlighted) above a trimmed quote block, "Why start a book club" section, custom engraved icons and current dividers, horizontal book rows with natural-shape covers, a 38-second "how a club works" video, CTAs now "Start a book club with your community" pointing at /start.
- 2026-12-08: Member accounts (email and password, 18+), My book clubs page, join by invite link or QR code, organizer setting for who can invite and a reset-link button, member list with roles, members propose books and organizers make one the next book in a tap, organizers sign in instead of needing the private link, and add-to-home-screen steps (/home-screen) for iPhone and Android.
- 2026-12-08: Supabase connected to Vercel (Jordan). This deploy applies database migrations 0001 to 0003.
- 2026-12-08: Anyone can start a club at /start (Adults, Dads, Moms, Kids, Kids & family; kids clubs need a parent). A 5-step setup follows (name and place, night, book criteria, first book, share). Organizer tools at /c/[slug]/organize via a private organizer link: invite link, meetings and books, record link with QR code, club details. Chapter pages gain add-to-calendar, invite, and a shelf of books read. Database migrations now apply themselves on production deploys (scripts/migrate.mjs).
- 2026-12-08: Homepage reworked: fish-and-current band no longer clips, "Find a club near me" removed, all four free tools shown in full, new "Why it matters" section with sourced quotes and stats from The New Dark Ages. Fixed Alice's author (Lewis Carroll).
- 2026-12-07: Site code moved into GitHub (chapter pages, meeting records, interest sign-up, book lists, final book-and-fish icon). Added `checks` CI, `ops/land.sh` and these ops files.

## 2026-12-08 · Homepage round 4 (PR 5)
- Book rows: covers all one size and bottom-aligned; title and author share two lines, cut with "..." after that. Rows scroll edge to edge of the screen while the first book lines up with the text.
- Kids row removed; added the 21st Century Parenting Foundation "Books on the Trends Facing Kids" row (65 books, screens first, topic under each) below the grown-ups row.
- Tool 4 now has a tap-through phone demo of the meeting record (src/components/RecordDemo.tsx): sample data, nothing saved.

## 2026-12-08 · Homepage rounds 5 and 6
- Book rows are looping carousels (src/components/BookCarousel.tsx): open centred on the best book, scroll forever both ways, arrow buttons on desktop. Grown-ups: top 31, best in the middle. Trends row: renamed "Books on the trends facing our kids", seeded shuffle so no two neighbours share a topic, 10 to 25 in the middle.
- Icons: place and time gets a calendar, go-round arrow moved clear of the people, record shows five stars.
- Copy: fire pit as a place; "Consider a book that multiple trusted lists agree on"; "Friends who hold you to it"; full New Dark Ages title; first quote full width, cover beside the second.
- Lists paragraph replaced by four noteworthy lists with sources plus "And N more".
- Video: only step titles spoken, reading pauses, step 1 example (one Saturday a month at 8pm), new record scene, no "No cost. Completely free." Draft voice is Kokoro; ElevenLabs voice pending.

## 2026-12-08 · Homepage round 7 (PR 8)
- Third book row "Books existing Read Upstream book clubs have read": The New Dark Ages and How the West Won (Provo) centred, then 41 Man Book Club (Bentonville) reads from 2023 to 2026, best-rated nearest the middle (src/data/club-reads.ts). Covers looked up on Open Library at request time, cached for 30 days, streamed in with Suspense.
- Illustrated lower-48 map (src/components/UsMap.tsx, us-atlas outline, engraved current lines, salmon pins) with the club list (Man Book Club first) and a start button at the bottom of tool 1.

## 2026-12-09 Homepage round 8 (traction + quote carousel)
- Traction strip under hero: Man Book Club (Bentonville, AR) reading together since June 2018; 43 books recorded (CLUB_READS + CENTRE); 2 clubs, linking to the map (#clubs-map).
- New Dark Ages block replaced by QuoteCarousel (cover left, quote right, dots/arrows, auto-advance until touched). Third quote verbatim from Marriott's essay: "The collapse of reading is driving declines in various measures of cognitive ability."

## 2026-12-09 Design system and dark mode
- New page /design-system (linked in the footer): principles, brand and semantic colours in light and dark, live WCAG contrast table, type scale, space, radius, shadow, motion, every component shown in both themes, imagery rules, voice, retired class names.
- Tokens: src/design/tokens.json is the single source. `npm run tokens` generates src/app/tokens.css (CSS variables + Tailwind theme). Tailwind's default palette and type sizes are switched off.
- Components in globals.css: btn-primary/secondary/quiet/sm, icon-btn, field (selects get a chevron and right padding), label, help, check, chip, segmented/segment, card, panel, band, eyebrow, badge, link.
- Whole site moved to semantic tokens (bg-page, text-fg, text-fg-muted, border-line, bg-accent, band, text-title...). Illustrations, map and stars draw with CSS variables so they follow the theme; the mark and QR codes keep fixed brand colours (src/design/brand.ts).
- Dark mode: moon/sun button in the header. Follows the system setting until a visitor picks; the choice is saved on the device and applied before first paint. Print always uses light.
- Guardrail: `npm run lint` (and CI) now fails on raw hex/rgb colours, retired class names, Tailwind palette colours or default type sizes in src/. `node scripts/tokens-codemod.mjs` rewrites old class names in branches made before this.
- Button hover is now a lighter salmon (ink text keeps 6:1); salmon text uses accent-text (#9C4A33 light) so it passes AA.

## 2026-12-09 Homepage round 11 (format video, tools copy)
- Video re-cut with 3s pauses after each point (scripts/video/make.py PAUSE=3; star round 0.8s per seat): 98.5s down to 67.6s, same ElevenLabs clips.
- Step cards hidden in a closed "Read the steps instead" accordion.
- "A page for your book club": top three (member proposals and votes with switch-up picks; meeting page with RSVPs and calendar; one link, short address and QR), then a concise Other features list (FeatureCallouts component).
- Section 4 retitled "Reflection and inspiration": record of every meeting (including imported history), a page on every listed book (/books), other clubs (/clubs), beside the record demo.

## 2026-12-10 Organizer dashboard
- /c/[slug]/dashboard (organizers only: signed-in organizer or organizer link): next meeting with RSVPs and who hasn't answered, 5 key numbers, attendance chart with 6-meeting average, books per year, reading by type against the club's target mix (from category tags), highest rated and fewest finished, members table (last 12, streak, reviews, drifting members), book picking, growth and email sign-ups. Code: src/lib/dashboard.ts.
- Linked from My book clubs (organizer rows) and the organizer tools header.
- New clubs (fewer than 4 past meetings) get a getting-started dashboard instead: 8-step checklist linking to where each step is done, who's in with the invite link and latest sign-ups, a first-meetings table, and early signs (RSVPs, people coming back, attendance, book picked ahead) with tips.

## 2026-12-10 My Events and header
- Header: About moved to footer only; signed out shows Sign up (sm+) and Sign in, signed in shows My Events and Sign out (sm+).
- /me is now "My Events": book clubs (organizers get Dashboard and Organizer tools links) and reading marathons you organize (Edit, Replies and headcount, Invite page).
- Migration 0028: marathon_events.organizer_id. Set when a signed-in person creates a marathon or opens its organizer link; that account can then open the organizer page without the key.

## 2026-12-10 Connected apps (Patrol Family link)
- My clubs → Connected apps (/me/connections): a member links another app (configured by env vars; Patrol Family first) and their own activity is sent as signed events: clubs joined/left, upcoming meetings, RSVPs, attendance, books finished, hosting, marathon replies; reviews and questions off by default. Per-topic and per-club switches, one-time history send, a "What we've sent" log, disconnect from either side. Hidden until the CONNECTED_APP_* variables exist.
- Contract: docs/connected-apps.md. Mock app: scripts/mock-connected-app.mjs. Migration 0029. Retries ride the daily cron.

## 2026-12-10 Developer platform (open API)
- /developers explains it; /developers/apps lets anyone signed in register an app (client ID + secret, redirect URIs, optional webhook URL, test webhook, new secret, delete).
- Sign in with Read Upstream: /oauth/authorize approval screen (OAuth 2.0 code + PKCE, scopes reading:read, reviews:read, reading:write); token and revoke at /api/v1/oauth/*.
- /api/v1: public clubs, club records, books, lists, marathons with no key (30/min per visitor); member endpoints /me, /me/clubs, /me/meetings, /me/reading, POST rsvp and review (60/min per token).
- Webhooks reuse the connected-apps outbox (one at a time per member, signed with the app's secret). My clubs → Connected apps lists approved apps with Disconnect. Footer links Developers. Migration 0031. Reference: docs/api.md.

## 2026-12-10 Homepage: clubs and read-a-thons side by side
- Under the map, book clubs take 2/3 of the width and upcoming read-a-thons the other 1/3, listing as many read-a-thons as clubs.
- Past 5 clubs, the homepage lists the 5 longest-standing and links "See all N book clubs" to /clubs.

## 2026-12-10 Homepage section order; read-a-thon tools
- New homepage section 1, "Tried and true solutions and tools": the map with book clubs and upcoming read-a-thons. Book lists is now 2, and the rest move down one.
- "See a real one" is now "See real ones" and goes to /clubs.
- /read-a-thons "Free tools" uses the same top-three-plus-other-features list as the homepage book club section, with new wall chart and clock icons.

## 2026-12-10 Homepage polish: club column, legend, drifting book rows, section order
- Section 1: "Start a book club" and "Already in a book club?" sit inside the 2/3 club column. "Plan a read-a-thon" is a small outline button like "Sign up". The map legend shows a book club pin, then the read-a-thon dot.
- BookCarousel takes `drift`: a slow rightward scroll (18px/s) that stops on hover, focus, touch, wheel or the arrow buttons, and never runs with reduced motion. The three section 2 rows use it, and every book links to its /books page (club-added books included).
- "A page for your book club" is now section 3 and "A format that works" is 4.

## 2026-12-10 Make the organizer dashboard easy to find
- My Events: an organizer's club card opens the dashboard and shows a Dashboard button; organizer clubs are listed first.
- Club page: organizers see a "You organize this club" bar with Dashboard and Organizer tools buttons.
## 2026-12-10 Homepage bottom bands
- Read-a-thons band is navy and the "Start a book club" band is white, and one current runs through both with no break at the seam.
- The cream strip between the last band and the footer is gone (the homepage cancels the footer's top margin).
- Map current now moves at the same on-screen speed as the hero and band currents (about 28px a second; was about 8). The map itself stays still.
## 2026-12-10 Club page polish, one page width, open invitations
- "Dad Book Club, Provo" is now "Dad Book Club" (migration 0034); suggested names no longer repeat the town.
- Visitors see only a club's city and the month of each meeting: no venue, address, schedule or times, on the club page, meeting pages, /clubs and the homepage demo. "Add to calendar" is members only.
- Club page: Our shelf, Proposed books (with who proposed each) and up to 20 switch-up picks use the design system's book row; new "Our reading, in numbers" charts.
- One body width for every page (layout.page, the `page` class); lint fails on a page that sets its own width.
- Meeting page: the book title is the page title, "No. 1 · February 2027" its eyebrow, the author its subtitle.
- My Events: 21st Century Parenting Book Club's next meeting shows for everyone as an invitation (OPEN_CLUBS); yes or maybe joins the club. Tentative dates show the month only; read-a-thon rows have covers; Sign out at the bottom removed.
- Read-a-thons can be marked "the day isn't settled yet" (month only); the Book of Mormon read-a-thon is (migration 0035).
- Switch it up uses the site's category tags (or whole types); picks favour books on the most lists and match the club's audience.
- "Outside the feed" removed from suggestions, examples and every club's criteria (migration 0036).
## 2026-12-10 Home screen steps on the homepage, open source line
- "Put Read Upstream on your home screen" steps now sit beside "Start a book club" at the bottom of the homepage; the /home-screen page and its footer link are gone (/home-screen redirects to /#home-screen).
- Homepage mission band says Read Upstream is open source and links to /developers.
- /developers "Full reference" button has the GitHub mark.
- Club audience icons for adults, parents, dads and moms show grown-ups only (no child figures).

## 2026-12-10 Homepage section 1 columns line up
- "Read Upstream book clubs" and "Upcoming read-a-thons" use text-subheading, not label.
- On md+ every club and read-a-thon row is 7.5rem tall, so the columns line up row for row. "Plan a read-a-thon" sits 2.5rem below its divider, the same as Sign up in its row.
## 2026-12-10 My Events: one list, one row format, reviews to share
- "Coming up" holds club meetings and read-a-thons together, soonest first; read-a-thons that are over move to "Read-a-thons you ran".
- One row format for meetings, read-a-thons and clubs: the row opens the public page, and whoever runs it gets one Manage button on the right. The rows of links under clubs and read-a-thons are gone.
- Organizer tools is now "Edit club", opened from an Edit button at the top right of the club dashboard (same address, so organizer links still work).
- What I've read shows your review under each book, with "Share on:" Goodreads, Amazon, StoryGraph and LibraryThing, and a Copy my review button.
- Connected apps lists the apps that integrate with Read Upstream (INTEGRATED_APPS): Patrol Family, with Connect, Reconnect or Manage, and "Coming soon" until its sync is switched on.
## 2026-12-10 Saved, then edit; fish bullets; club page fixes
- Design rule "Saved, then edit" (design system, AGENTS.md, `src/components/Saved.tsx`): saved information reads as facts with one Edit button; fields only in the Edit view. Applied to club page details, meeting details, who came and developer apps.
- Bulleted lists use `list-fish` (the salmon fish); lint fails on hyphen and disc bullets.
- Book rows: club page rows run full device width like the homepage, and covers sit on one baseline so the text under every cover shape lines up.
- Organizers can switch off "Encourage participants to invite people", which hides the Invite someone card on the club page (migration 0038, `chapters.invite_prompt`).
- What we've read shows each finished member's stars and review. Members see all, with names; visitors see only what members chose to show everyone.
- My Events is now My Account (11 Dec): a sub-menu under the header with Dashboard (organizers), Book Club, Events and Settings, each its own page under /me. Dashboard and Book Club have a toggle between your clubs. Events ends with Past events. Settings holds Your account, Connected apps and the home-screen steps. Your initials and name sit at the right of the sub-menu; the "Signed in as" eyebrow and the club page's "You organize this club" banner are gone (Edit club sits on the club title's row). Phones get a menu button in the header with every link, the My Account tabs and the light/dark switch.
- Events and reviews (11 Dec): Events lists Coming up soonest first, six at a time with See more, then every Past event latest first, in the same row as upcoming, with search and filters for club, kind and year. Your reviews (with Copy and share) moved to the Book Club tab's "Books the club has read" and the meeting page's "Your take"; the club page and book page already list them.
- Clubs menu (11 Dec): the header has Books, Clubs and My Account, each with a sub-menu. Clubs: Book Clubs, Start a Book Club, Bring Your Book Club. Books gains Read-a-thons. My Account's Book Club tab is My Book Clubs. Every page in a section shows its sub-menu with the tab it sits under lit, however deep (a meeting lights Book Clubs, or My Book Clubs for members, whose breadcrumbs start at My Account). The header link follows whichever sub-menu is on the page. Book sub-pages, the read-a-thon invite form, a club's join page and Your apps got breadcrumbs.
- My Account (11 Dec): Dashboard is Organizer, at /organizer (/me/dashboard redirects). Every My Account page opens the same way: the title at the left (Organizer Dashboard, My Book Clubs, Events, Settings) and the main action at the top right (the club toggle with Edit club or Start a book club under it, Plan a read-a-thon, Edit). The club's name is a section title on Organizer; its Club page link is gone. The signed-in name sits at the left of the Books and Clubs sub-menus too. Faster: My Account tabs and the header link are prefetched in full, the header goes straight to the first tab instead of through /me's redirect, the session lookup is one query and runs once per request, and a loading state under the sub-menu covers the rest.
- Header and My Account (11 Dec): the sub-menu bar is gone. Books, Clubs and My Account each open a dropdown of their pages on hover, and your initials sit at the far right (Settings and Sign out; Sign in and Sign up when signed out). Light and dark moved to Settings. Organizer lists every club you organize, one after another, with Edit club on each title row; Getting started folds; a scrollable Meetings table (every past meeting) replaces Your first meetings. My Book Clubs lists every club, with an Organizer / Member toggle for organizers, and each club's shelf as a book row. New My Reviews tab: every review, tagged with its club.
## 2026-12-29 Leftovers from the December requests
- Read-a-thon rows on the homepage and /read-a-thons use each one's full name, "[Book] Read-a-thon", as the invites do.
- The read-a-thon form's street address drops down suggestions as you type, like the club forms (`AddressInput` takes a `name` for forms that submit themselves).
- "Weekend lock-in" is now "weekend read-a-thon" in the three plans that still said it. "Your stars" is "Your rating", and "town" is "city"; `npm run lint` now catches both in sentences.
## 2026-12-29 Read-aloud log
- My Account has Read-alouds: days, hours and books so far this year, then every entry, newest first. Members add, edit, delete and download their own; only they see it (migration 0055).
- Apps can add to it with a member's approval: the `readalouds:write` permission and `/api/v1/me/read-alouds`. An entry is a book, a day and minutes, never anything about kids; any other field is refused.
- The privacy page, /developers and the family app standard say so. The approval screen says "Hear about your reading as it happens" only when the app asked to read it.
