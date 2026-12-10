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

- **Saved, then edit.** Once something is saved, show it as read-only information (`SavedFacts` + `Fact` from `src/components/Saved.tsx`) with one Edit button. Open fields belong only in the Edit view (Save and Cancel), which closes on save. Never leave a saved form sitting open with a "Saved." note. Jordan has asked for this more than once; it applies to every form on the site. Switches that save on change are settings and are fine.
- **Fish bullets.** Bulleted lists use `list-fish`, never hyphens, dashes or `list-disc` (lint fails on them).
- **Book rows.** Every horizontal row of book covers is `BookCarousel`, full device width (the default `bleed`), with covers bottom-aligned so the text under them lines up.
- **One page width.** Every page's outer box is `page` (see /design-system).
