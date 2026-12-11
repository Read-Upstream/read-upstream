-- Jordan, 11 Dec: the Provo Canyon Young Men Book of Mormon read-a-thon needs one more
-- chaperone. Ask for one more than the chaperones already listed, so its invite shows
-- "We need 1 more chaperone" with a sign-up. Only if the organizer hasn't set a number yet;
-- they can change it on the edit form.
update public.marathon_events
set details = details || jsonb_build_object(
  'chaperonesNeeded',
  coalesce(jsonb_array_length(case when jsonb_typeof(details->'chaperones') = 'array' then details->'chaperones' end), 0) + 1
)
where slug = 'provo-canyon-young-men-book-of-mormon' and not (details ? 'chaperonesNeeded');
