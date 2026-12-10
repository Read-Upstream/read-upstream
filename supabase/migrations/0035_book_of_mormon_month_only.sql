-- Jordan, 10 Dec: the Provo Canyon Ward Book of Mormon read-a-thon's day isn't settled
-- (1 January was a placeholder), so it shows as "January 2027" everywhere until the
-- organizer unticks "The day isn't settled yet" on the read-a-thon's edit form.
update public.marathon_events
set details = details || '{"monthOnly": true}'::jsonb
where slug = 'provo-canyon-ward-book-of-mormon' and not (details ? 'monthOnly');
