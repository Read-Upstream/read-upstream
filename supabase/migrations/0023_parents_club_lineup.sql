-- Read Upstream Parents Book Club lineup: March 2027 The Anxious Generation, April 2027 10 to 25.
-- Month precision: the day is set once the January survey of sign-ups is in.
insert into public.meetings (chapter_id, number, date, date_precision, book_title, book_author, book_cover_url)
select id, 2, date '2027-03-01', 'month', 'The Anxious Generation', 'Jonathan Haidt', 'https://covers.openlibrary.org/b/id/15104803-M.jpg'
from public.chapters where slug = 'read-upstream-parents'
on conflict (chapter_id, number) do nothing;

insert into public.meetings (chapter_id, number, date, date_precision, book_title, book_author, book_cover_url)
select id, 3, date '2027-04-01', 'month', '10 to 25', 'David Yeager', 'https://covers.openlibrary.org/b/id/14829977-M.jpg'
from public.chapters where slug = 'read-upstream-parents'
on conflict (chapter_id, number) do nothing;
