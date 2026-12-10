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

-- Renamed: the club reads nonfiction social science only. The URL (/c/read-upstream-parents) stays the same.
update public.chapters set
  name = 'Read Upstream Parents'' Social Science Book Club',
  about = 'A virtual Read Upstream book club, so you can see what a good book club feels like. We read social science that matters for parents today. Every session is recorded and shared on the Read Upstream YouTube channel.',
  criteria = array[
    'Relevant to raising kids in the 21st century',
    'Social science nonfiction',
    'Readable in a month',
    'Outside the feed'
  ]
where slug = 'read-upstream-parents';
