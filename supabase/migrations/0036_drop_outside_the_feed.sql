-- Jordan, 10 Dec: "Outside the feed" doesn't say anything clear. It's gone from the suggested
-- book criteria, so take it off every club that kept the suggestion too.
update public.chapters
set criteria = array_remove(array_remove(criteria, 'Outside the feed'), 'Outside the feed: nothing we''d see trending this week')
where 'Outside the feed' = any(criteria) or 'Outside the feed: nothing we''d see trending this week' = any(criteria);
