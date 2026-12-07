-- The first chapter. Its record key is generated at random by the database;
-- read it in the Supabase table editor (chapters.record_key) or set your own:
--   update chapters set record_key = '<your code>' where slug = 'provo-dads';

insert into public.chapters (id, slug, name, place, schedule, meeting_time, criteria, format)
values (
  '8b0c6a0e-4f6e-4d3a-9a51-2f1f6c1d0a01',
  'provo-dads',
  'Dad Book Club, Provo',
  'Startup Building, Provo, Utah',
  'Saturdays at 8 PM, about once a month',
  '8 PM',
  array[
    'On Audible, 5 to 18 hours long',
    'Fiction welcome',
    'Outside the feed',
    'Ties back to fatherhood or manhood',
    'No how-to or productivity self-help',
    'Partisan books welcome if they are the most rigorous of their kind, with balance across camps'
  ],
  array[
    'Each of us in turn rates the book, 1 to 5 whole stars, and makes his own points while the others chime in',
    'Go round until everyone is done',
    'Together we pick the next book and date, no vote',
    'Fill in the record before we leave'
  ]
)
on conflict (slug) do nothing;

insert into public.meetings (chapter_id, number, date, book_title, book_author, book_cover_url) values
  ('8b0c6a0e-4f6e-4d3a-9a51-2f1f6c1d0a01', 1, '2026-11-21', 'The New Dark Ages', 'James Marriott', null),
  ('8b0c6a0e-4f6e-4d3a-9a51-2f1f6c1d0a01', 2, '2026-12-12', 'How the West Won', 'Rodney Stark', 'https://covers.openlibrary.org/b/id/7279432-M.jpg'),
  ('8b0c6a0e-4f6e-4d3a-9a51-2f1f6c1d0a01', 3, '2027-01-02', null, null, null)
on conflict (chapter_id, number) do nothing;
