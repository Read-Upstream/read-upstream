-- No upcoming meeting planned (Jordan, 16 Dec): an organizer can say on purpose that the club has nothing on the
-- calendar, so the club page and My Book Clubs show that plainly instead of asking for a next meeting.
-- It only counts while no upcoming meeting exists; adding one shows it as usual (src/lib/clubs.ts nothingPlanned).
alter table public.chapters add column if not exists no_meeting_planned boolean not null default false;
