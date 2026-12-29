# Queue

Ordered list of what's next. Top item is next. Move items to `LOG.md` when done.

## Launch (Saturday 12 Dec 2026)
2. Check readupstream.org end to end on a phone: home, /c/provo-dads, record form for meeting No. 1, interest sign-up, /lists.
3. Fill in the record for Provo No. 1 (The New Dark Ages).
4. Turn on branch protection on main (Jordan: see `FOR-JORDAN.md`).

## After launch
- A public "send us your list" channel needs an email address first.
- Marathons follow-ups: email organizers their link and families the final details (needs the email service); no-account "suggest a better split" form.
- Email service (Resend): password reset, meeting reminders, organizer link recovery.
- Google and Apple sign-in.
- Let organizers pick a book straight from /lists ("Choose for my club").
- Research the two missing Foundation-list trends (girls; boys, with Boys Adrift).

## Book pages (catalog at /books/modules)
Every proposed or added book is queued in the GitHub issue "Book pages to prepare" (label `book-queue`) and prepared by the daily "Prepare book pages" task with `ops/BOOK_PAGE_CHECKLIST.md`.

1. Jordan reviews the module catalog (M1–M20 live, P1–P20 proposed) and the three open questions at the bottom of /books/modules.
2. Enrichment run: GitHub Action pulls Open Library + Wikidata for every book (page counts, setting, awards, adaptations, missing covers), opens a PR.
3. Text analysis batches of 25 public domain books, most-listed first (add to data/book-analysis/texts.json; the book-analysis Action does the rest).
4. Club guides in batches of 10–25: books clubs here read or proposed, then the 67 on 4+ lists, then top kids' lists. Drafts until reviewed.
