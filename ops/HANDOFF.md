# Read Upstream: complete handoff (9 Dec 2026)

This is everything a new Claude needs to pick up Read Upstream with no access to the old project's memory, threads or chat. Treat every ruling here as settled; don't re-ask it. Where something is open, it says so. No secret values are in this file; each section says where secrets live.

---

## 1. What Read Upstream is

- **readupstream.org**: free, open source, no ads, no affiliate links, no revenue. Tools for starting and running book clubs, led by parents (but open to anyone).
- **Purpose (Jordan):** reverse the trend of raising a post-literate generation. Parents who want a few like-minded allies, not a big social scene, draw support from each other to swim upstream against screen culture.
- **Legal home:** a program of the **21st Century Parenting Foundation** (21CPF; nonprofit umbrella, not yet formed; domains 21stcenturyparentingfoundation.org and 21cparenting.org owned). Sister programs: First Rungs (firstrungs.org, open youth capability ladders) and an endocrine-safe product catalog.
- **Not Patrol Family.** Patrol Family (patrolfamily.com) is a separate benefit corporation. Strict separation: no Patrol Family branding, code or private data in Read Upstream. The Patrol Family folder on Jordan's Mac is a read-only source, never a place to write Read Upstream work.
- **How Patrol Family is credited (ruled 9 Dec):** as founding supporter, not co-brand, mirroring how FirstRungs.org credits it. Footer: "A free program of the 21st Century Parenting Foundation. Supported by Patrol Family." About page has a Supporters section (Patrol Family = "Founding supporter"). The supporters list lives in `src/lib/site.ts`. No Patrol Family logos on club or marathon pages.
- **No founder section and no founder name on the site** (Jordan removed it 9 Dec, PR 24).
- **Market gaps it fills:** lists ranked by how many trusted lists include a book; a starter kit; pooling interest until a club forms nearby; notes shared across clubs; parents, families and dads, where the market is thinnest. Bookclubs.com is product-design inspiration only.

## 2. Confirmed brand (7 Dec 2026, all confirmed by Jordan)

- **Vision:** "Screen addiction is a powerful current, and it's carrying a whole generation away from reading. Kids who read deeply learn to think for themselves, and no one shapes a kid's reading more than their parents. So put the phone down and pick up a book, alongside families who want the same. Read upstream."
- **Mission:** "Everything a book club needs, free forever: good books, a simple format, and a record of what you read together." (For anyone, not just parents.)
- **Raving fan:** "A parent who feels the feed is winning and wants their family on the other side of it. They're busy and serious about it, and they want a few allies rather than a big social scene. They'll start a club for themselves or for their kids if someone hands them the tools. Often they're the friend who already says 'we should read that together.'"
- **Personality:** steady, literate, resolute, warm, unpretentious. Never preachy, cutesy-cozy, academic or trendy.
- **Spectrums:** balanced feminine/masculine; "grown-up but not old"; economical; classic with modern restraint; serious with warmth; quiet; simple; subtle; organic.
- **Palette ("river at dawn", Direction A):** ink `#1E2E3A`, paper `#F6F1E7`, salmon `#D9826A`, current gray `#7A8A92`. Headlines are solid ink, high contrast (a faint headline was rejected). Button text is ink on salmon. Dark mode: ink-blue night `#111A21`; button hover lighter salmon `#E59A84`; salmon text uses accent-text `#9C4A33` in light mode for AA.
- **Type:** Newsreader (headings) + Inter (UI).
- **Art direction:** engraved/woodcut current lines; a small salmon pointing upstream; book covers as the main imagery; no stock photos of people. No club photos exist yet.
- **Mark/icon (final):** paper-white open book on an ink rounded square, salmon (facing left, swimming upstream) across the pages, gray ripples on the pages, paper wave below. Jordan rejected icons that drop the book or put the fish above it.
- **Ruling:** kids' book clubs are allowed; a kids club's admin is always a parent. The site is not dad-only (Jordan's network just happens to be dads). The homepage must sell the free club-running tools to organizers.

**Brand files:** in the repo (`public/`, `src/components/Mark.tsx`, `src/design/brand.ts`) and on Jordan's Mac at `Desktop/21st Century Parenting Foundation/Read Upstream/Brand/` (icon.svg = mark.svg, mark-on-ink.svg, favicon.svg/.ico, icon-192/512.png, apple-touch-icon.png, github-avatar-512.png, github-social-preview.png). The brand board (design canvas) and a filled Notion copy "Brand Strategy Session: Read Upstream" exist in the old account; the Notion page is in Jordan's workspace.

## 3. Voice and content rules

- Write **"kids"**, never "children".
- **Never call a book club a "chapter"** in visible copy (the code still says chapter), and never frame clubs as franchises of a central body: organizers are in full control of their club, and Read Upstream is a tool that helps them (Jordan, 12 Dec). Never assume meetings are at night or in the evening.
- **No affiliate links anywhere.** Plain Amazon links only, with `tag=` and `ref=as_li_` stripped. One plain buy link per book.
- Credit every source list by name and link; link to lists rather than reproducing them.
- Meeting records are tied to the club, never to a member's name.
- Jordan likes concise copy (he has asked for 40 to 50% cuts) and prefers short videos over long text sections.
- **Videos:** voice says only step titles; pause for viewers to read on-screen text; about **3-second pauses** after each point (10 s was too long); never say "No cost. Completely free." Voice is ElevenLabs "Brian" (voice id nPczCjzI2devNBz1zQrb, model eleven_multilingual_v2). Kokoro TTS was rejected as fake-sounding.
- Copyright for book pages: full text only for US public domain (published 1930 or earlier; 1931 joins on 1 Jan 2027). In-copyright books: facts only, quote at most one short line. Never paste Wikipedia text (CC BY-SA clashes with CC BY 4.0); Wikidata (CC0) is fine. No Goodreads data.
- Homepage New Dark Ages quotes and stats are verbatim from cited published sources (`src/data/new-dark-ages.ts`). The book is *The New Dark Ages* by James Marriott (2026).

## 4. How Jordan works (follow these)

- **Never ask Jordan to use Terminal.** Never make him do anything Claude can do. He only does: accounts, DNS, secrets (pasted only into the service that needs them), rulings, anything sent in his name, money, and GitHub/repo settings the agent can't change. Anything that needs him gets complete click-by-click steps.
- **Priorities, not dates.** "I don't do dates. I do priorities." Merge work when it's ready; don't hold it for a launch date.
- **Decisions:** give concrete options with a recommendation (decision cards work well). Don't make him ask for the next step: hand him the full queue of what he can act on.
- **One merge card per PR.** Auto mode won't merge unless Jordan's own message said "merge", so ask once per PR with a card naming it; his yes covers it. Merge promptly after a yes and check the live site.
- Explain work as what it does for people, not by PR numbers (but stamp anything he must act on with its PR number).
- Use people's real names, never letter labels. In outreach, suggest lunch or just meeting up, not "over coffee". When a design needs a book cover, get the image yourself.
- Mountain time (America/Denver).
- He wants Read Upstream run like his **First Rungs** project: cloud threads with GitHub access, Claude pushes branches, opens PRs, merges after checks; Vercel auto-deploys main. Cloud threads are preferred over Remote Control on his Mac (RC push approvals confused him). Use RC on the Mac only for things the cloud can't reach (ElevenLabs).

## 5. Stack, repo and how code ships

- **Repo:** github.com/Read-Upstream/read-upstream (GitHub org **Read-Upstream**, public). Code Apache-2.0 (`LICENSE`), content CC BY 4.0 (`LICENSE-CONTENT`). Could later move to a 21CPF org. The Claude GitHub App is installed on the org.
- **Stack:** Next.js 16 (App Router, TypeScript; read `AGENTS.md`: this Next.js differs from training data, docs are in `node_modules/next/dist/docs/`), React 19, Tailwind 4, Supabase (Postgres), Vercel. Fonts Newsreader + Inter.
- **Ship flow:** work on a `claude/...` branch in a fresh cloud clone; run `npm run lint` and `npm run build`; push; open a PR with `gh api`; ask Jordan with a merge card; land with `ops/land.sh <pr>` (uses `PUT pulls/{n}/update-branch` to bring main in, waits for the `checks` CI, then squash-merges). Vercel deploys main to readupstream.org; every PR gets a preview (previews need a Vercel login). Add a line to `ops/LOG.md` for visitor-visible changes.
- **Ops files:** `ops/QUEUE.md` (ordered next work), `ops/LOG.md` (changes), `ops/FOR-JORDAN.md` (only things Claude can't do, click-by-click), `ops/COMMON.md` (rules every agent follows), `ops/land.sh`, and this `ops/HANDOFF.md`.
- **Migrations self-apply** on Vercel production builds (`npm run build` runs `scripts/migrate.mjs` using `POSTGRES_URL_NON_POOLING`; applied list in table `public._migrations`). Never ask Jordan to run SQL. Files in `supabase/migrations/` (0001 to 0012 on main; 0013 in open PR 39).
- **CI workflows:** `.github/workflows/checks.yml` (lint + build; the required `checks`), `book-analysis.yml` (runs `scripts/analyze_text.py` on non-main pushes when `data/book-analysis/texts.json` changes and commits results; the bot's commit doesn't trigger checks, so push a commit after it). `book-enrichment` arrives with PR 37.
- **Design system:** source of truth `src/design/tokens.json` -> `npm run tokens` -> `src/app/tokens.css`. Components in `src/app/globals.css` (btn-primary/secondary/quiet/sm, icon-btn, field, label, help, check, chip, segmented/segment, card, panel, band, eyebrow, badge, link). Semantic classes only (bg-page, bg-surface, text-fg, text-fg-muted, border-line, bg-accent, text-accent-text, text-on-accent, band...). `npm run lint` fails on raw hex/rgb, Tailwind palette colours, default type sizes or retired class names; `node scripts/tokens-codemod.mjs` fixes old branches. Selected states via aria-pressed/checked, never hardcoded. Fixed brand colours (mark, QR) in `src/design/brand.ts`. Dark mode toggle in header (`ThemeToggle.tsx`, localStorage `ru-theme`); print forced light. Reference page: /design-system.
- **Environment quirks:** the cloud container can't curl readupstream.org, Wikipedia, Open Library, Gutenberg, Wikidata or ElevenLabs. Read the live site with WebFetch or a browser; fetch external data through GitHub Actions that open PRs; do ElevenLabs on the Mac. POST /merges is blocked by the proxy (hence update-branch). Force-pushing a merged branch is blocked: start a fresh `claude/<topic>-<timestamp>` branch.
- **Gotchas:** PostgREST embeds become ambiguous (500) when a junction table links the same two tables; name the FK, e.g. `people!proposals_person_id_fkey`, `people!club_emails_sender_id_fkey`. Don't call `revalidatePath` in organizer actions (it remounts the page mid-setup). Add any new top-level route to the reserved words in `src/lib/short-names.ts` once PR 39 lands.

## 6. Accounts and services (where things live; no secret values)

| Service | Status | Notes |
|---|---|---|
| GitHub org Read-Upstream | Live | Repo read-upstream. Claude GitHub App installed. Branch protection on main NOT yet on (see FOR-JORDAN.md). A public `Read-Upstream/.github` org-profile README was requested 7 Dec; check whether it exists. |
| Vercel | Live | Project `jordan-clives-projects/read-upstream`, linked to the repo, deploys main to readupstream.org. Env vars live in Vercel → Settings → Environment Variables. Daily cron `/api/cron/reminders` at 15:00 UTC (`vercel.json`). |
| Supabase | Live | Project "Read Upstream", connected to Vercel through the Supabase → Vercel integration (sets SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY / SUPABASE_SECRET_KEY, POSTGRES_URL, POSTGRES_URL_NON_POOLING, NEXT_PUBLIC_SUPABASE_URL). Service key used server-side only; RLS on every table. |
| Namecheap | Live | Registrar for readupstream.org (DNS points at Vercel). |
| Resend (email) | **Pending Jordan** | Chosen 9 Dec. Sending domain `mail.readupstream.org`; DNS in Namecheap: `send.mail` MX + SPF, `resend._domainkey.mail` DKIM; key goes in Vercel as `RESEND_API_KEY`. Until it exists, every email feature sends nothing (code is merged). After setup: verify a real password-reset email. Free tier = 100/day. |
| Anthropic (Claude) | **Pending Jordan** | Added 11 Dec for the reading-history paste box on Edit club: Claude reads a messy pasted list (email threads, Goodreads shelves) into books with month and year. Key goes in Vercel as `ANTHROPIC_API_KEY`. Without it the box still works with the rule-based reader (one book per line). Model `claude-opus-5-5`, low effort, one call per paste. |
| ElevenLabs | Set up on Mac | Key in `Desktop/21st Century Parenting Foundation/Read Upstream/video-voice/.env` (gitignored) and macOS Keychain. Used via Remote Control on the Mac. Clips committed to `scripts/voice/`. |
| Sentry (errors) | Live | Added 15 Dec. Project `patrol-family/read-upstream` (Jordan's Patrol Family org). DSN is in `src/lib/sentry-options.ts` (`SENTRY_DSN` overrides, empty turns it off). Errors only, no tracing or replay; query strings scrubbed because reset, organizer and invite links carry secrets there. |
| CRON_SECRET | In Vercel | Protects the cron route. |
| Notion | Jordan's workspace | Brand Strategy Session copy for Read Upstream. |

**Secrets that exist but are NOT in this file:** organizer keys for each club (only their sha256 is stored, in `chapters.organizer_key_hash`; Jordan holds the Provo and Bentonville organizer links), meeting record keys (`chapters.record_key` in Supabase), marathon organizer keys, invite codes, all API keys. Ask Jordan to look up a link in his old chat if needed; never paste one into a repo, PR or issue.

## 7. Clubs on the site

- **Provo Dads** (`/c/provo-dads`), Jordan's club. Startup Building, Provo, Saturdays 8 PM. No. 1 Sat 21 Nov 2026 *The New Dark Ages*; No. 2 Sat 12 Dec 2026 *How the West Won* (Rodney Stark); No. 3 Sat 2 Jan 2027. Criteria: on Audible, 5 to 18 hours; fiction welcome; outside the feed; ties back to fatherhood or manhood; no how-to or productivity self-help; rigorous partisan books welcome with balance across camps. Format: each person in turn rates 1 to 5 stars and speaks to their points, go round until done, group picks next book and date (no vote). Jordan is away roughly 25 Jan to late April 2027; a co-host runs Provo then. He plans an online club (8 PM Central, a different Saturday) before late January.
- **Man Book Club, Bentonville AR** (slug `bentonville-readers`), run by Micah Roberts; reading together since 2018 (homepage traction says June 2018; club "since" is set to February 2018). Jordan said 8 Dec "act as though Micah has approved", so its data is published. Created on prod 9 Dec; history to import: 114 rows, Feb 2018 to Nov 2026, from Micah's "Man Book Club" sheet. The organizer link goes to Micah via Jordan.
- Homepage shows "2 clubs so far", the longest-standing club line, and live "books read together".

## 8. Live features and routes (main, 9 Dec)

**Public site**
- `/` homepage: current-and-salmon hero, traction strip, "Why start a book club" (four points: One routine time; Friends who hold you to it; Become a more interesting person; Positive influence on your kids), the four tools, "How a club works" voiced video, looping book carousels (top books; 21CPF "Books on the trends facing our kids"; books existing clubs have read), US clubs map, New Dark Ages quote carousel.
- `/lists`: 26 noteworthy lists (17 original incl. the 21CPF list, plus 9 added 8 Dec), toggled with checkbox dropdowns; books rank by how many selected lists include them.
- `/books`, `/books/[slug]`, `/books/[slug]/json`, `/books/modules`: per-book reference pages (pilot: Anne of Green Gables, The Great Gatsby, To Kill a Mockingbird) and the module catalog (M1 to M20 live, P1 to P20 proposed).
- `/clubs`: "What clubs are reading" network page (per-club opt-out, `chapters.listed`).
- `/bring`: "Your club isn't the only one reading upstream" pitch for existing clubs. CTA "Already in a book club? Bring it here." / "Bring your club".
- `/start`: start a club (new vs already meets; audiences Adults, Dads, Moms, Kids, Kids & family; kids clubs need an "I'm a parent" tick). Name is suggested from audience + town, not asked.
- `/marathons`, `/marathons/[id]`: read-aloud scripture/classic marathons (9 books on shelves Scripture, Classics, Kids today), pacing calculator, wall chart, 47-second voiced playbook video.
- `/marathons/invite`, `/marathons/e/[slug]`, `/marathons/e/[slug]/organize?k=`: marathon invite, replies and private organizer tallies.
- `/about` (mission, vision, Supporters), `/design-system`, `/home-screen` (add-to-home-screen steps).

**Club pages and tools**
- `/c/[slug]`: club page (criteria, next meeting, shelf newest first, add to calendar, invite, half-star club ratings, install nudge).
- `/c/[slug]/m/[number]`: one page per meeting: RSVPs, host, place, time, pre-meeting questions; after the date it becomes the record (attendance, stars + short reviews).
- `/c/[slug]/m/[number]/record?k=`: the shared end-of-meeting record form (anonymous ratings, average shown only when 3+ finished, questions, who should read it, books mentioned, next book and date).
- `/c/[slug]/m/[number]/calendar`: .ics.
- `/c/[slug]/organize?k=`: private organizer tools (no account needed; key remembered on the phone): invite link and QR, meetings and books, record link, settings (book picking: organizer picks by default, member voting optional; who can invite; proposal cap per member, default 5; target reading mix for weekly switch-up picks; automatic emails).
- `/c/[slug]/email`: email the club (organizers and the next host). Templates: next book / we picked, meeting details, recap, vote is open, welcome. Automatic next-book, recap (day after), welcome emails, each off by default, sent as the organizer who turned them on. Replies go to the sender's own inbox. Cap 2 club emails/day. All behind RESEND_API_KEY.
- `/c/[slug]/join`, `/c/[slug]/download` (CSV of the club record).
- Weekly "switch it up" picks: 6 books/week to diversify against the club's target mix; in the app only, never emailed (ruled).
- **Members:** `/signup`, `/signin`, `/me` (My clubs, What I've read), `/forgot`, `/reset`, `/unsubscribe`, `/api/unsubscribe`. Email + password, 18+ only (kids join via a parent). Members propose books; organizers make one the next book in a tap.
- `/api/cron/reminders`: reminders two days before each meeting, recap and automatic emails.

## 9. Code map (where things are)

- `src/lib/site.ts` site constants, mission, vision, supporters. `src/lib/clubs.ts`, `src/app/club-actions.ts`, `src/app/c/[slug]/organize/` club setup and organizer tools. `src/lib/meetings.ts`, `src/app/meeting-actions.ts` meeting pages. `src/lib/members.ts` accounts (Supabase Auth admin API + own hashed session cookie). `src/lib/history.ts` imported history (`meetingDateLabel`). `src/lib/email.ts`, `reminders.ts`, `club-email.ts`, `email-templates.ts` email. `src/lib/switchups.ts`, `src/data/book-genres.json` switch-up picks.
- Books: `src/data/books.json` (1,690 entries) built by `scripts/build_books.py` + `scripts/add_lists.py` from `data/lists/` + `lists.json` (the original 17 came from Jordan's "Most Noteworthy Books" spreadsheet, not in the repo). Book pages: `src/lib/books.ts`, `book-page.ts`, `book-modules.ts` (module registry; refer to modules by id), `src/components/book/` (`modules.tsx`, `layout.tsx` ranking), guides `src/data/book-guides.ts`, analysis `data/book-analysis/texts.json` -> `src/data/book-analysis/`.
- Marathons: `data/marathons/*.json` -> `scripts/build_marathons.py` -> `src/data/marathons.json` + `public/marathons/<id>.json`; `src/lib/marathons.ts`, `src/app/marathons/`; tables `marathon_events`, `marathon_responses`. Video: `scripts/record_marathon_video.js`, clips `scripts/voice/marathon/`, output `public/video/marathon-playbook.mp4`.
- Homepage: `src/app/page.tsx`, `src/components/` (BookCarousel, QuoteCarousel, UsMap, ChapterPreview, RecordDemo, Icons, ClubIcons), `src/data/club-reads.ts`, `src/data/new-dark-ages.ts`; video `scripts/how-a-club-works-video.html` + voiceover text.
- Local dev with no Supabase keys stores data in `.data/local-db.json` seeded with Provo (record code `dev-provo-key`).

## 10. Rulings log (by area)

**Clubs and members**
- Organizers get back in with a private organizer link, no accounts required (8 Dec). Only the key's hash is stored.
- Member accounts are email + password, 18+ (8 Dec).
- Book picking is a club setting; default "organizer picks"; voting optional (9 Dec).
- Existing clubs: full "Bring your club" flow, network-led message "Your club isn't the only one reading upstream" ("a memory" rejected as too small) (9 Dec). Jordan recruits clubs himself; "send us your list" runs through Jordan until an email address exists.
- Existing clubs may have no set day/time ("About once a month") and skip the next date.
- Club emails: replies go to the sender's inbox; each member emailed separately; opt-out; 2/day cap (9 Dec). Templates + optional automatic sends (9 Dec).
- Switch-up picks: in the app only, never emailed (9 Dec).
- Email provider: Resend (9 Dec).
- Short club address: card recommended `readupstream.org/<name>` (without /c/), and PR 39 is built that way; confirm Jordan's pick before merging (see open items).

**Book pages**
- Full five-priority plan approved, three pilot pages first (9 Dec).
- Approved proposed modules: P1 P2 P4 P5 P7 P8 P11 P12 P14 P18 P19 P20 (P ids stay stable).
- No guide review step ("what's the point?"): guides carry an "AI-drafted guide" badge; fixes via "Suggest a change".
- Keep one plain buy link.
- Layout: top 12 applicable modules up front in reading order, the rest in one closed "More about this book" panel. Fixed, uncounted: M1, M2, P14, M19, M20. Kids books move kids notes, words to know and the read-aloud marathon up.
- M4 bars fill from the left; M5 rows = list count, bar length = books; M6 approved; M11 meeting planner removed (clubs discuss the whole book in one meeting). Guide questions are for one whole-book meeting, grouped To open / The big questions / Closer to home / Last word.
- P12 shows only public meeting-record questions (pre-meeting questions are members-only).
- Enrichment run approved: Action `book-enrichment`, `scripts/enrich_books.py` -> `src/data/book-enrichment.json`, hand fixes in `data/enrichment/overrides.json`.

**Marathons**
- Scripture Marathons are a first-class category, section titled "Read-aloud marathons"; each event named by its book.
- No tradition labels on scripture books; Doctrine and Covenants removed (9 books now).
- Role sheet removed (purpose met organically) and "Ways to finish" removed; written playbook replaced by the voiced video.
- Jordan is not credited by name.
- Pilot: Book of Mormon with his ward's young men, Fri evening + Sat lock-in; date by ward survey (1 to 2 Jan 2027 or MLK weekend 15 to 16 Jan). Pacing flag: BoM is 266,938 words, about 28 h at 160 wpm, so his schedule needs much faster reading than typical read-aloud. A New Testament pilot is sought with a church in Salt Lake City.

**Site**
- Design system and dark mode (9 Dec). Patrol Family credit as supporter; no founder name (9 Dec). Homepage "Why start a book club" is four points with no description lines (9 Dec).
- "Cheap Sex" no longer appears in the homepage trends row (still on /lists).

## 11. Open items and pending decisions (as of 9 Dec, 22:20 UTC)

**Open PRs**
1. **PR 37, book pages: top-12 layout, enrichment run, 11 approved modules** (branch `claude/book-enrich-1796853117`). Enrichment (Wikidata + Open Library for all 1,690 books; first run matched 1,206 on Wikidata, hit a bug, fixed, re-running). Next: check enrichment results, screenshots, merge card. P18 (HathiTrust word stats for in-copyright books) is the next PR after.
2. **PR 39, club short addresses, stable QR codes, printable club card** (branch `claude/club-app-1796854044`; migration 0013 `chapters.short_name`). Routes: `/<short>` via `src/app/[short]`; `/<club>/rate?k=` opens the latest meeting's record; `/<club>/join?i=`; `/c/<slug>/card` printable card; manifest start_url `/me`. Waiting on Jordan's answer to the address-format card (recommended `readupstream.org/<name>`, which is how it's built; the alternative is `readupstream.org/c/<name>`). Then post the merge card.

**In progress**
3. **Homepage section rework** (Jordan feedback 9 Dec): re-cut the "how a club works" video with about 3-second pauses (re-time existing clips; voice changes need the Mac); put the two rows of step cards ("Starting a book club", "How a meeting runs") in a closed accordion below the video; rewrite "A page for your book club" as top three reasons (from member proposals, RSVPs/meeting pages, switch-up picks, club emails/templates, short address and QR, voting, reviews, history) plus a fourth "Other features" block; **retitle "A record of every meeting"** in the spirit of "a rich platform for your book club's reflection and inspiration" and fold in club history and ratings (incl. imported past books), book analyses and module pages, what other clubs read and love (/clubs), weekly switch-up picks, discussion guides and read-aloud marathons. Merge with a card.

**Waiting on Jordan**
4. **Resend setup** (account, DNS records in Namecheap, RESEND_API_KEY in Vercel). Then verify a real reset email and the reminders.
5. **Branch protection on main** (steps in `ops/FOR-JORDAN.md`).
6. Review the module catalog at /books/modules if he hasn't finished.

**Queue (priority order, from ops/QUEUE.md)**
- Launch checks: walk readupstream.org on a phone (home, /c/provo-dads, record form for No. 1, sign-up, /lists); fill in Provo No. 1's record with Jordan.
- Import Man Book Club's full history through /bring and hand Micah the organizer link via Jordan.
- Book pages: text analysis in batches of 25 public-domain books (most-listed first; add to `texts.json`); club guides in batches of 10 to 25 (books clubs here read/proposed, then the 67 on 4+ lists, then top kids lists).
- Marathons follow-ups: email organizers their link (needs Resend); no-account "suggest a better split" form (currently GitHub issues); BoM page + wall chart ready before the pilot; New Testament pilot.
- Google and Apple sign-in. "Choose for my club" from /lists. Organizer link recovery by email (needs Resend).
- Research the two missing 21CPF-list trends (girls; boys, with *Boys Adrift*).
- Online club before late January; hand Provo to the co-host for 25 Jan to late April 2027.
- Candidate book lists not yet added: Guardian 100 novels, Le Monde 100, NEA Teachers' Top 100, SLJ Top 100 chapter/picture books, NPR 100 SF/fantasy, St. John's College reading list.

## 12. Planning docs in the old account (summaries are above)

Book pages plan; club admin plan; marathons recommendations; "Bring your club" pitch kit (QR at `bring-your-club/qr-readupstream-bring.png` in the old project files); the brand board; the build spec (also on the Mac at `Desktop/21st Century Parenting Foundation/Read Upstream/BUILD SPEC — Read Upstream launch (2026-12-12).md`). These are private to the old account; everything decided in them is captured in this file.

## 13. Files on Jordan's Mac

- `Desktop/21st Century Parenting Foundation/` holds foundation projects, with `Read Upstream/` inside (Brand, build spec, video-voice, original web code with a git bundle). Keep it separate from `Desktop/Patrol Family/`, which is read-only for Read Upstream.
