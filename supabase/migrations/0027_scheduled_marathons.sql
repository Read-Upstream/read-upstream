-- Scheduled marathons can be listed publicly (homepage map, /marathons "Coming up").
-- New invites stay unlisted unless the organizer opts in. lat/lng place the dot.
-- A private event is never named or linked in public lists; only its town shows.
alter table public.marathon_events add column if not exists listed boolean not null default false;
alter table public.marathon_events add column if not exists is_private boolean not null default false;
alter table public.marathon_events add column if not exists lat double precision;
alter table public.marathon_events add column if not exists lng double precision;

-- Jordan's two Sundance, UT marathons. Times, venue and host are placeholders
-- until confirmed; the organizer links were given to Jordan privately (only the
-- sha256 of each key is stored here).
insert into public.marathon_events (slug, marathon_id, details, private, final_date, organizer_key_hash, listed, is_private, lat, lng)
values
  ('provo-canyon-ward-book-of-mormon', 'book-of-mormon', '{"marathonId": "book-of-mormon", "presetId": "weekend", "group": "Provo Canyon Ward", "host": "the Provo Canyon Ward", "audience": "Ward members, youth and families", "dates": ["2027-01-01"], "days": [{"label": "Friday", "start": "17:00", "end": "24:00"}, {"label": "Saturday", "start": "07:00", "end": "20:00"}], "placeName": "", "town": "Sundance, UT", "overnight": false, "sleeping": "", "chaperones": [], "food": "", "cost": "", "bring": "Your own copy of the Book of Mormon, if you have one.", "rules": "Phones go in a bin at the door. One voice at a time. Snacks and water out the whole time.", "formsUrl": "", "replyBy": "", "note": ""}'::jsonb, '{"address":"","email":""}'::jsonb,
   '2027-01-01', '283f59dddacb4769aa17b4fa72e7b19b3a4dcf93182ed02332beabb891718ccc', true, false, 40.3917, -111.5866),
  ('christmas-carol-sundance-ba6f1a', 'christmas-carol', '{"marathonId": "christmas-carol", "presetId": "evening", "group": "Private group", "host": "the hosts", "audience": "", "dates": ["2026-12-20"], "days": [{"label": "Sunday", "start": "18:00", "end": "21:30"}], "placeName": "", "town": "Sundance, UT", "overnight": false, "sleeping": "", "chaperones": [], "food": "Hot cocoa at the break.", "cost": "", "bring": "", "rules": "Phones go in a bin at the door. One voice at a time. Snacks and water out the whole time.", "formsUrl": "", "replyBy": "", "note": ""}'::jsonb, '{"address":"","email":""}'::jsonb,
   '2026-12-20', 'dd3b7d2f14b10aacc1a529f25a2e7066cd35e4ed3e6a22ff0fca71a4bc6ad4d5', true, true, 40.3917, -111.5866)
on conflict (slug) do nothing;
