# Read Upstream

**Everything a book club needs, free forever: good books, a simple format, and a record of what you read together.**

Screen addiction is a powerful current, and it's carrying a whole generation away from reading. Read Upstream helps people start and run book clubs that swim against it. It is a program of the 21st Century Parenting Foundation: free, open source, no ads, no affiliate links.

Live at [readupstream.org](https://readupstream.org).

## What it does

- **Book lists you can toggle.** Well-known best-book lists plus the foundation's own list. Turn lists on and off; books rank by how many of your selected lists include them.
- **Club pages.** Each club belongs to its organizer. It names itself for its own community and shows its book criteria, its format, the next book, and everything it has read. Visitors see only the club's city and the month of each meeting.
- **Meetings.** Members RSVP, propose and pick books, and add questions. Afterwards they rate the book and fill in the record together: the questions it raised, who should read it, and what's next. The average rating shows once at least three people have finished.
- **Read-a-thons.** Plan a day of reading aloud, with a schedule, an invitation and a headcount.
- **Open data.** A free [public API](docs/api.md) for books, lists and clubs.

## Start a book club

All it takes is a place, a regular time, a few people, and a first book. Visit [readupstream.org/start](https://readupstream.org/start). Clubs for kids are welcome, always with a parent running the club. The club is yours: you decide how it runs, and Read Upstream gives you the tools.

## Contribute

Help is welcome, with or without code. [CONTRIBUTING.md](CONTRIBUTING.md) covers setup and how changes get in, and the [good first issues](https://github.com/Read-Upstream/read-upstream/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22) are a place to start. Everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md). Report security problems privately, as [SECURITY.md](SECURITY.md) explains.

## Run it locally

You need Node.js 22.18 or later. No accounts or keys.

```bash
npm ci
npm run dev
```

Open http://localhost:3000. With no Supabase keys set, the app saves data in `.data/local-db.json`, seeded with a sample club. [CONTRIBUTING.md](CONTRIBUTING.md#set-up) shows how to sign in and run that club locally.

## Production setup

- **Hosting:** Vercel, building from this repository.
- **Database:** Supabase, connected to the Vercel project through Vercel's Supabase integration, which sets the keys. New files in `supabase/migrations/` run in order during each production build.
- **Security model:** the service role key is used only on the server. Row Level Security is on for every table. The public key can read only basic club details; it can never read members, anyone's individual rating, where a club meets or interest sign-ups. All writes go through the server, which checks who is signed in and what they may do.
- **Interest pooled by area:** `select * from interest_by_area;` in the SQL editor.

## Book list data

`src/data/books.json` is built by `scripts/build_books.py` from a spreadsheet export of the source lists plus `src/data/foundation-list.json`. Every Amazon link has affiliate parameters stripped. Covers come from the [Open Library Covers API](https://openlibrary.org/dev/docs/api/covers). Each source list is credited by name and linked; we link to lists rather than reproduce them.

## Tech

Next.js (App Router, TypeScript), Tailwind CSS, Supabase (Postgres), Vercel. Fonts: Newsreader and Inter.

## License

Code: [Apache License 2.0](LICENSE). Content (text, book list curation, brand artwork): [Creative Commons Attribution 4.0](LICENSE-CONTENT).
