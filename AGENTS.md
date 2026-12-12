<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Read Upstream design rules agents keep missing

- **Saved, then edit.** Once something is saved, show it as read-only information (`SavedFacts` + `Fact` from `src/components/Saved.tsx`) with one Edit button. Open fields belong only in the Edit view (Save and Cancel), which closes on save. Never leave a saved form sitting open with a "Saved." note. Jordan has asked for this more than once; it applies to every form on the site. Switches that save on change are settings and are fine. No autosave text fields either (no save on blur, no "saves as you type"): the meeting record lived in permanent edit mode until Jordan caught it again on 11 Dec. `npm run lint` now fails on both.
- **Fish bullets.** Bulleted lists use `list-fish`, never hyphens, dashes or `list-disc` (lint fails on them).
- **Book rows.** Every horizontal row of book covers is `BookCarousel`, full device width (the default `bleed`), with covers bottom-aligned so the text under them lines up.
- **One page width.** Every page's outer box is `page` (see /design-system).
- **One page title.** Every page's title is `<PageTitle>` (`src/components/PageTitle.tsx`), with its breadcrumbs, lead and main action. The gap under it to the first row of controls is the `space.title` token on every page, so don't add a top margin to what follows. Never put an eyebrow above a page title (Jordan, 11 Dec); lint fails on a hand-made `<h1>` and on an eyebrow right above one.
- **Seven type styles.** `text-title`, `text-headline`, `text-heading`, `text-subheading`, `text-base`, `text-sm`, `text-xs`, and nothing else (Jordan, 11 Dec). `text-display` and `text-lg` are retired; lint fails on them and on one-off `text-[…]` sizes.
- **No divider lines, but keep section edges.** No `border-t`/`border-b`/`border-y`, `divide-y` or `<hr>` between list rows or blocks inside a page (Jordan, 11 Dec); separate those with spacing. Section edges stay (Jordan, 12 Dec): the header's bottom rule, the top and bottom of a full-width band (the traction strip under the hero), a banner, a panel's header and footer, a table's head row, a dashed "below this line" marker. Mark each with a `/* section-edge */` comment so lint lets it through. Cards keep their outline; a chart's baseline is marked `token-exempt`.
- **Numbered steps.** Anything numbered in order uses `src/components/Steps.tsx` (Jordan, 12 Dec): `StepNumber`, the plain serif rust digit on its own row (never a number in a circle or badge), above a numbered section's title; and `StepCards` for step cards, with the number top left, the icon below it, the title and text to the right of the icon, two cards per row (one on phones). Don't hand-build step cards.
- **Ratings, not stars.** User-facing text says "rating" ("rated 4 out of 5"), never "stars" (Jordan, 11 Dec). The star icons and the API's `stars` field stay.
- **Plain labels, no capitals.** A label over a value, a group or a block is `font-semibold` (`text-sm font-semibold` in dense panels and dashboard tiles), as `<Fact>` does. `eyebrow` is only the short kicker over a card or a section heading (a date, a club's name). Lint fails on any other `uppercase` and on an eyebrow used as a `<dt>`, `<th>` or `<h2>`–`<h6>` (Jordan, 12 Dec: fewer text styles).
- **Middle dot between facts.** Facts on one line are separated by " · ", never a hyphen, dash or bar (lint fails on `{" - "}` and friends). En dashes stay for ranges.
- **Page action top right.** A page's one action (Edit club, Manage) is `<PageTitle action>`, a secondary button at the top right; breadcrumbs go in `<PageTitle crumbs>`.
- **Shared parts, not copies.** Share is `CopyShare`: one button that shares only the link, or copies it and says "Link copied" where there's no share sheet; no "Join me at…" text and no separate Copy link button (Jordan, 12 Dec), so every shared page needs a good Open Graph title and image; meetings use `MeetingWhen`, `MeetingRecord`, `RsvpSummary`, `CalendarButtons`, `ReviewQuote`; forms shared by clubs and read-a-thons use `OptionCards`, `AudiencePicker`, `OrganizerEmail`, `BookPicker`, `AddressInput`; genres are `GenreTag`. The phone menu is `MobileMenu` (full screen, card groups) and the footer says "Read Upstream is free and open source". See /design-system#standards.
- **Under 3 seconds.** Every page opens in under 3 seconds on a phone: cache pages everyone sees the same way (`revalidate = 60`), at most two database rounds per page, and a `loading.tsx` with `<PageLoading>` per section.
- **One word for one thing.** "Virtual", never "online", for clubs and meetings by video call (Jordan, 12 Dec: 100% consistent, the announcement bar included); "kids", not "children"; "book club", never "chapter" (see below); "Organizer Dashboard", not "console". The list is `src/design/glossary.json`, shown at /design-system#words; lint fails on a listed word in anything people read.
- **Clubs belong to their organizers.** Read Upstream never calls a club a "chapter" and never presents clubs as franchises, branches or members of a central organization (Jordan, 12 Dec: no organizer should feel like a franchise owner of a club defined by a larger entity). Organizers are in full control of their own club; Read Upstream is a free, useful tool that helps them accomplish their mission. Write copy that way: "your club", the organizer decides, Read Upstream helps. Lint (`src/design/glossary.json`) fails on club-sense "chapter" (your chapter, start a chapter, chapter organizer, Read Upstream chapter); a book's chapters are fine. The database table is still `chapters`; that is a code name only.
