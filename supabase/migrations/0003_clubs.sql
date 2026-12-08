-- Self-serve clubs: anyone can start a chapter from /start.
-- Organizers get back in with a private organizer link. Only a SHA-256 hash of
-- the key is stored, so the database never holds the link itself.

alter table public.chapters add column if not exists audience text not null default 'adults';
alter table public.chapters drop constraint if exists chapters_audience_check;
alter table public.chapters add constraint chapters_audience_check
  check (audience in ('adults', 'dads', 'moms', 'kids', 'family'));
alter table public.chapters add column if not exists town text;
alter table public.chapters add column if not exists zip text check (zip is null or zip ~ '^[0-9]{5}$');
alter table public.chapters add column if not exists ages text;
alter table public.chapters add column if not exists about text;
alter table public.chapters add column if not exists organizer_key_hash text;
alter table public.chapters add column if not exists organizer_email text check (organizer_email is null or length(organizer_email) <= 254);
alter table public.chapters add column if not exists creator_ip_hash text;
alter table public.chapters add column if not exists setup_done boolean not null default true;
create index if not exists chapters_creator_recent on public.chapters (creator_ip_hash, created_at);

-- Public columns only. Keys, email and zip stay private.
revoke select on public.chapters from anon, authenticated;
grant select (id, slug, name, place, schedule, meeting_time, criteria, format, created_at, audience, town, ages, about)
  on public.chapters to anon, authenticated;

-- The first chapter.
update public.chapters
set audience = 'dads',
    town = coalesce(town, 'Provo, Utah'),
    organizer_key_hash = coalesce(organizer_key_hash, '513941e8b2d2e8fa97ed6fd092a0fe102c0c2521e5d4a0eb6b58beb2b39de139')
where slug = 'provo-dads';
