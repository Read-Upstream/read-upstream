-- Read Upstream Parents Book Club: Jordan's details.
-- Open to all adults; monthly at 9 PM Eastern (6 PM Pacific, mid-morning in
-- China), day to be set with the people who sign up; the organizer picks the
-- books; first book The New Dark Ages. Sessions are recorded for YouTube.
update public.chapters set
  audience = 'adults',
  time_zone = 'America/New_York',
  schedule = 'About once a month at 9 PM',
  meeting_time = '9 PM',
  book_picking = 'organizer',
  about = 'A virtual Read Upstream book club, so you can see what a good book club feels like. We read books that matter for parents today, social science and fiction alike. Every session is recorded and shared on the Read Upstream YouTube channel.',
  criteria = array[
    'Relevant to raising kids in the 21st century',
    'Social science, or fiction with the same themes',
    'Readable in a month',
    'Outside the feed'
  ],
  format = array[
    'We record each session for the Read Upstream YouTube channel',
    'Each of us in turn rates the book, 1 to 5 whole stars, and makes our points while the others chime in',
    'Go round until everyone is done',
    'Fill in the record before we sign off'
  ]
where slug = 'read-upstream-parents';

update public.meetings m set
  book_title = 'The New Dark Ages',
  book_author = 'James Marriott',
  book_cover_url = 'https://images1.penguinrandomhouse.com/cover/9780385552943'
from public.chapters c
where m.chapter_id = c.id and c.slug = 'read-upstream-parents' and m.number = 1;
