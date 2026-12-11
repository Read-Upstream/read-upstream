-- Jordan, 11 Dec: the site talks about ratings, not stars. Clubs that kept the default
-- "how a meeting runs" wording get the new phrasing; anything an organizer wrote themselves
-- is left alone (only these exact phrases change).
update public.chapters
set format = array(
  select replace(replace(f, 'rates the book, 1 to 5 whole stars, and', 'rates the book from 1 to 5 and'),
                 'gives the book 1 to 5 stars and', 'rates the book from 1 to 5 and')
  from unnest(format) with ordinality as t(f, i)
  order by i
)
where exists (
  select 1 from unnest(format) as f
  where f like '%1 to 5 whole stars%' or f like '%gives the book 1 to 5 stars%'
);
