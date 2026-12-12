# Read Upstream

**Everything a book club needs, free forever: good books, a simple format, and a record of what you read together.**

Screen addiction is a powerful current, and it's carrying a whole generation away from reading. Read Upstream helps people start and run book clubs that swim against it. It is a program of the 21st Century Parenting Foundation: free, open source, no ads, no affiliate links.

Live at [readupstream.org](https://readupstream.org).

## What it does

- **Book lists you can toggle.** Sixteen well-known best-book lists plus the foundation's own list. Turn lists on and off; books rank by how many of your selected lists include them.
- **Club pages.** Each club belongs to its organizer. It names itself for its own community and shows where and when it meets, its book criteria, its format, the next book, and everything it has read.
- **Meeting records.** At the end of a meeting, everyone opens the same link on their phone. Each phone rates the book anonymously (finished or not, 1 to 5 whole stars). Together, the group adds the questions the book raised, who should read it, books mentioned, and the next book and date. The average rating only shows once at least three people have finished. Nothing is ever tied to a name.
- **Interest sign-up.** People with no club nearby leave a zip code and email. Sign-ups are pooled by area so people can be introduced once there are enough.

## Start a book club

All it takes is a place, a regular time, a few people, and a first book. Visit [readupstream.org/start](https://readupstream.org/start). Clubs for kids are welcome, always with a parent running the club. The club is yours: you decide how it runs, and Read Upstream gives you the tools.

## Run it locally

You need Node.js 20 or later.

```bash
npm install
npm run dev
```

Open http://localhost:3000. With no Supabase keys set, the app stores data in `.data/local-db.json`, seeded with the Provo club. The local record code for Provo is `dev-provo-key`, so the record form is at
http://localhost:3000/c/provo-dads/m/2/record?k=dev-provo-key.

## Production setup

- **Hosting:** Vercel, building from this repository.
- **Database:** Supabase. Run the files in `supabase/migrations/` in order in the Supabase SQL editor (or with the Supabase CLI). Connect Supabase to the Vercel project through Vercel's Supabase integration, which sets `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
- **Security model:** the service role key is used only on the server. Row Level Security is on for every table. The public key can read clubs (the `chapters` table, without their record codes), meetings, meeting notes and per-meeting results; it can never read individual ratings or interest sign-ups. All writes go through server actions that check the club's record code.
- **Record codes:** each club has a `record_key`, created at random by the database. Read or change it in the Supabase table editor (`chapters.record_key`). Share it with the club's hosts; the record link is `/c/<club>/m/<meeting number>/record?k=<code>`.
- **Interest pooled by area:** `select * from interest_by_area;` in the SQL editor.

## Book list data

`src/data/books.json` is built by `scripts/build_books.py` from a spreadsheet export of the source lists plus `src/data/foundation-list.json`. Every Amazon link has affiliate parameters stripped. Covers come from the [Open Library Covers API](https://openlibrary.org/dev/docs/api/covers). Each source list is credited by name and linked; we link to lists rather than reproduce them.

## Tech

Next.js (App Router, TypeScript), Tailwind CSS, Supabase (Postgres), Vercel. Fonts: Newsreader and Inter.

## License

Code: [Apache License 2.0](LICENSE). Content (text, book list curation, brand artwork): [Creative Commons Attribution 4.0](LICENSE-CONTENT).
