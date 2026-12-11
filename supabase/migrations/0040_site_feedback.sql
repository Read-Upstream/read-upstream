-- Jordan, 11 Dec: a Feedback tab on every page. Feedback from a book page is a suggestion for that book, as
-- before; from any other page it has no book, and says which page it came from.
alter table public.book_suggestions alter column book_slug drop not null;
alter table public.book_suggestions alter column book_title drop not null;
alter table public.book_suggestions add column if not exists page_path text check (length(page_path) <= 300);
