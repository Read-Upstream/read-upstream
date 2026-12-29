# How work gets done on Read Upstream

Rules every Claude agent follows when working on this repo. Adapted from the First Rungs setup, 7 Dec 2026.

## Who does what
- **Claude** does all code and content, research, reviews and merges, and keeps `ops/QUEUE.md`, `ops/LOG.md` and `ops/FOR-JORDAN.md` current.
- **Jordan** only does: creating accounts, DNS records and secrets; rulings; anything sent in his name; money; GitHub and repo settings (branch protection, deleting branches), which the agent environment can't change. He never uses Terminal. Anything that needs him goes in `ops/FOR-JORDAN.md` as click-by-click steps.
- Never put a secret in the repo, an issue, a PR or a chat. Jordan pastes each key only into the service that needs it (usually Vercel → Settings → Environment Variables, or the Supabase → Vercel integration).

## How a change ships
1. A builder agent works in a fresh clone in Claude's cloud workspace, on its own `claude/...` branch.
2. It runs `npm run lint` and `npm run build` locally, pushes, and opens a pull request with `gh api`.
3. A reviewer pass that did not write the change reads the diff, fixes small issues on the branch, and lands it with `ops/land.sh <pr>`: main is merged into the branch, the `checks` CI must pass, then it squash-merges.
4. Vercel deploys main to readupstream.org on every merge, and every PR gets a preview link.
5. Add a line to `ops/LOG.md` for anything that changes what visitors see.
6. A pull request from outside the project gets a full read before its checks run or it lands, with extra care for `supabase/migrations/`, `.github/`, `package.json` and `scripts/migrate.mjs`, which can touch the live site or its keys. Welcome the person, answer within a few days, and follow `CONTRIBUTING.md`.

## What needs Jordan's ruling first
- New visible design he hasn't already described or approved (the brand is set: see the brand board).
- Anything published about a real person or chapter beyond what's ruled.
- Anything sent in his name, any money, any new account.

## Content rules
- Write "kids", not "children".
- No affiliate links anywhere. Plain Amazon links only, with `tag=` and `ref=as_li_` stripped.
- Credit every source list by name and link; link to lists rather than reproducing them.
- Meeting records are tied to the chapter, never to a member's name.
- Read Upstream is separate from Kapow (called Patrol Family until 22 Dec 2026): no Kapow branding, code or private data here, beyond the supporter credit and its card in Connected apps. Read Upstream keeps its own voice: none of Kapow's comic style or words.

## Licences
Code is Apache-2.0 (`LICENSE`); content is CC BY 4.0 (`LICENSE-CONTENT`).
