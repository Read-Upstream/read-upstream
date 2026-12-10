-- Jordan's own invite (Provo Canyon Young Men, Book of Mormon, date still being
-- picked: Jan 1-2 or Jan 15-16) is the real event, so it's the one listed. The
-- placeholder Provo Canyon Ward event from 0027 comes off the page and map; its
-- invite link still works.
update public.marathon_events set listed = true, is_private = false, lat = 40.3917, lng = -111.5866
where slug = 'provo-canyon-young-men-book-of-mormon';
update public.marathon_events set listed = false
where slug = 'provo-canyon-ward-book-of-mormon';
