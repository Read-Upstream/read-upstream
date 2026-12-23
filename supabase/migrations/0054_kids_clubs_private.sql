-- Kids' and family clubs start with where and when they meet hidden from visitors (Jordan, 22 Dec). Off = hidden; an
-- organizer can switch it on in Edit club. Only counts for those two kinds of club: see src/lib/clubs.ts hidesWhere.
-- Existing kids' and family clubs start hidden too.
alter table public.chapters add column if not exists shows_where boolean not null default false;

-- The site reads clubs with its own server key only. The public key no longer reads where or when any club meets.
revoke select (town, place, schedule, meeting_time) on public.chapters from anon, authenticated;
drop policy if exists "public read meetings" on public.meetings;
drop policy if exists "public read notes" on public.meeting_notes;
