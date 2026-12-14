# Book page checklist

Every book on Read Upstream gets the same page. This is the one way to prepare it, so no book is missing its
summary, cover, sources or links. Jordan, 10 Dec: "the preparation process needs to be standardized so that we
always get all the information and book cover and sources and links etc for every book we list."

## Where the work comes from

- **The queue** is the GitHub issue labeled `book-queue`, titled "Book pages to prepare". The `book-queue` Action
  rewrites it every morning from `readupstream.org/api/book-queue` (`src/lib/book-queue.ts`). A book drops off
  on its own once its page is complete.
- **Order:** books a club here proposed, scheduled or read come first (most clubs first), then the rest of the
  catalog, most-listed first. A book a club proposes today is at the top tomorrow morning.
- **Who works it:** the scheduled "Prepare book pages" task in Claude, every day at 1:23 PM Mountain. It takes the
  top books, follows this checklist, opens one pull request per batch and merges it once CI passes. Batches are up
  to 25 books.

## Every new book gets a page (Jordan, 14 Dec)

"Make sure new books added to ReadUpstream.org always have a page. That's one of the key ongoing work items of
maintaining this website." A book a club proposes, schedules or reads is live at `/books/<slug>` straight away,
with a cover and facts from the Open Library lookup; the daily run then completes it. So that no club book waits:

- **Club books are never held back.** Every club book in the queue goes into that day's batch, past the 25 cap and
  even when an earlier book-pages PR is still open (then on its own small PR).
- **The queue shows when each club book was added**, so one left more than a day stands out.
- **A club book that can't be completed** (not really a book, an edition that can't be found) is named in the PR
  and to Jordan, not skipped quietly.

## The checklist, for every book

Tick every line. The queue checks the first six from the site's data; the others are checked by hand.

1. **What the book is about.** Two to four plain sentences in our own words: who, what happens or what it argues,
   and why people read it. No publisher copy, no Wikipedia text, no quotes. Goes in `src/data/book-summaries.json`
   by slug (a club guide's summary replaces it once the guide exists).
2. **Club guide.** The pilot-style guide: summary, why read it now, setting, themes, kids' notes with ages, and
   discussion questions (to open, the big questions, closer to home, last word). Catalog books: draft
   `data/guides/<slug>.json`, then run `python3 scripts/build_guides.py`. Books only clubs added (not on any list):
   draft `data/guides/<slug>.json` the same way, with `"title"` and `"author"` (and `"olWork"` if known), using the
   slug from the queue. The `store-links` Action looks up these books too.
3. **Cover.** A real cover for the edition clubs are likely to read. If the covers Action finds none or a wrong one,
   add a hint in `data/covers/hints.json` (`{"<book id>": {"q": "...", "olWork": "OL…W"}}` or a direct `url`).
   Club-added books take the cover from Open Library through the book lookup.
4. **Facts.** Author, first publication year and page count are right. Fix a wrong match in
   `data/enrichment/overrides.json` (catalog books) or `CLUB_BOOK_GENRES` (genre of a club-added book).
5. **Direct store links.** Goodreads, Amazon, StoryGraph and LibraryThing open the book's own page, never a
   search. The IDs live in `src/data/store-links.json` (keyed by slug: `isbn13`, `isbn10`, `asin`, `goodreads`,
   `librarything`, `storygraph`); the `store-links` Action fills them from Wikidata and Open Library whenever
   `books.json` changes on a branch. Check the entry; StoryGraph has no open source, so paste its id
   (`app.thestorygraph.com/books/<id>`) and any missed or wrong id into `data/store-links/overrides.json`.
   Plain links, no affiliate code.
6. **Sources.** At least one source for the facts on the page, listed in the guide's `sources`
   (Open Library work, Wikidata, the publisher or the prize's own site). Link to them; never copy their text.
7. **Lists.** The page names every list the book is on (automatic for catalog books). A club-added book that
   belongs on a list we carry is noted in the PR for Jordan.
8. **Awards.** Only awards checked against the prize's own site or a reliable record. If it can't be verified,
   leave it out and say so in the PR.
9. **Free and library copies.** Public-domain books get their Project Gutenberg, Standard Ebooks and LibriVox links
   (automatic), and go into the next text-analysis batch (`data/book-analysis/texts.json`).
10. **Look at the live page** after the merge: summary, cover, guide, store link and sources all show.

## Rules that hold for every page

- **Copyright:** books still in copyright get facts and our own words only, at most one short quote. No Goodreads
  data. Never paste Wikipedia (it is CC BY-SA); linking to it is fine.
- **No mention of AI** anywhere in site text.
- **Kids' notes** name the ages and anything a parent would want to know first (violence, language, themes).
- **One pull request per batch**, on the working branch, assigned to Jordan, with the books listed in plain words.
