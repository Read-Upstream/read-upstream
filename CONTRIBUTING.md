# Contributing to Read Upstream

Thanks for helping people read together. You don't have to write code: fixing a book's details, reporting a bug or making a page easier to read all help.

## Pick something

- **New here?** Start with a [good first issue](https://github.com/Read-Upstream/read-upstream/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22). Each one says which file to open and how to tell when it's done.
- **Want something bigger?** See [help wanted](https://github.com/Read-Upstream/read-upstream/issues?q=is%3Aissue+is%3Aopen+label%3A%22help+wanted%22).
- **Found a bug, a wrong book detail, or have an idea?** [Open an issue](https://github.com/Read-Upstream/read-upstream/issues/new/choose).
- **Found a security problem?** Don't open an issue about it. Follow [SECURITY.md](SECURITY.md).

Comment on an issue before you start, so two people don't do the same work. For a small fix, go straight to a pull request. Open an issue first for a new feature, a new page, a new dependency, a design change or a database change.

## Set up

You need Git and Node.js 22.18 or later. No accounts, keys or database.

```bash
git clone https://github.com/Read-Upstream/read-upstream.git
cd read-upstream
npm ci
npm run dev
```

Open http://localhost:3000. With no Supabase keys set, everything you do is saved in `.data/local-db.json` on your computer. Delete that file to start again.

**To try the members' and organizer's pages:**

1. Create an account at http://localhost:3000/signup. Any made-up email works, and nothing is sent.
2. Open http://localhost:3000/c/provo-dad-book-club/organize?k=dev-provo-organizer. This makes your local account the sample club's organizer.
3. Open http://localhost:3000/c/provo-dad-book-club/m/1 to see a meeting and its record.

## Find your way around

| Where | What |
|---|---|
| `src/app/` | Pages and server actions (Next.js App Router) |
| `src/components/` | Shared parts. Look here before building a new one |
| `src/lib/` | Logic: clubs, meetings, dates, book picks, data access (`db.ts`) |
| `src/data/`, `data/` | Books, guides and lists, and the hand fixes that go into them |
| `src/design/` | Design tokens and the word list |
| `scripts/` | Automated checks (`check_*.mjs`) and data tools |
| `supabase/migrations/` | Database changes, in order |
| `docs/api.md` | The public API reference |

This project uses a new version of Next.js. If something doesn't work the way you remember, the matching docs are in `node_modules/next/dist/docs/`.

## Make the change

- Keep each pull request to one thing.
- **Design:** use the shared parts and tokens shown at http://localhost:3000/design-system. [AGENTS.md](AGENTS.md) lists the rules people miss most.
- **Words:** short and plain. Say "kids", "book club", "Virtual" and "read-a-thon". The full list is in `src/design/glossary.json`.
- **Clubs belong to their organizers.** Read Upstream gives them tools and never speaks for them.
- **Books:** facts, and at most one short quote. Don't paste text from Wikipedia, Goodreads, publishers or reviews. Store links are plain, with no affiliate codes.
- **Privacy:** never put real people's details in code, test data, screenshots or issues. Read Upstream holds no kids' data.
- **Database changes** run on the live site when they are merged, so agree on them in an issue first. Add a new numbered file in `supabase/migrations/`, and never edit an old one.

## Check it

```bash
npm run lint    # code style, design rules, wording and the tests
npm test        # only the tests
npm run build   # also checks the types
```

GitHub runs `lint` and `build` on every pull request, and both must pass.

**Tests come with the change.** When you add or change logic in `src/lib/`, add to the matching `scripts/check_*.mjs`, or write a new one and add it to `test` in `package.json`. They are plain Node scripts that stop with an error when a result is wrong; `scripts/check_club_addresses.mjs` is a good one to copy. For a change people can see, look at it on a phone-sized screen, in light and dark.

## Open the pull request

Fork the repository, push a branch and open a pull request against `main`. Say what changed and why, and link the issue. Add before and after screenshots if it's visible.

A maintainer reviews every pull request from outside the project before it's merged, and has the final say on what goes in. If something needs changing, we'll say what and why. Merged changes go live at [readupstream.org](https://readupstream.org) within minutes.

## License

You keep the copyright to your work. By contributing, you agree to share code under the [Apache License 2.0](LICENSE) and content (text, book guides, artwork) under [Creative Commons Attribution 4.0](LICENSE-CONTENT). Only contribute work you have the right to share.

Everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md).
