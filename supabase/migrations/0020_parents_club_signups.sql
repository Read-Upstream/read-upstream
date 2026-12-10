-- "Parents" as a club audience (moms and dads reading together).
alter table public.chapters drop constraint if exists chapters_audience_check;
alter table public.chapters add constraint chapters_audience_check
  check (audience in ('adults', 'parents', 'dads', 'moms', 'kids', 'family'));

-- Open sign-up: anyone can leave their email on the club page, to hear when it
-- starts or to be invited. Emails are private to the club's organizers.
alter table public.chapters add column if not exists open_signup boolean not null default false;
grant select (open_signup) on public.chapters to anon, authenticated;

create table if not exists public.club_signups (
  chapter_id uuid not null references public.chapters on delete cascade,
  email text not null check (length(email) between 3 and 254),
  name text check (name is null or length(name) <= 80),
  ip_hash text,
  created_at timestamptz not null default now(),
  primary key (chapter_id, email)
);
create index if not exists club_signups_ip_recent on public.club_signups (ip_hash, created_at);
alter table public.club_signups enable row level security;
revoke all on public.club_signups from anon, authenticated;

-- Read Upstream Parents Book Club: the foundation's own online club, starting
-- February 2027. Jordan runs it; the organizer link was given to him privately
-- (only its sha256 is stored). Schedule, link and first book are filled in on
-- the organizer page.
insert into public.chapters
  (slug, name, audience, about, virtual, time_zone, open_signup, criteria, format,
   organizer_key_hash, setup_done, listed, existing_club, who_can_invite)
values (
  'read-upstream-parents',
  'Read Upstream Parents Book Club',
  'parents',
  'Moms and dads anywhere, reading books worth talking about, together online.',
  true,
  'America/Denver',
  true,
  array[
    'Ties back to parenting, family or the life of the mind',
    'Readable in a busy month',
    'Fiction and nonfiction both welcome',
    'Outside the feed'
  ],
  array[
    'Each of us in turn rates the book, 1 to 5 whole stars, and makes our points while the others chime in',
    'Go round until everyone is done',
    'Together we pick the next book and date, no vote',
    'Fill in the record before we sign off'
  ],
  'f5411d65cdd824193d7117a5b91f3a3859ef02d2e705248e0df510ab203ca938',
  true,
  true,
  false,
  'organizers'
)
on conflict (slug) do nothing;

-- The first meeting: February 2027 (the exact day comes later).
insert into public.meetings (chapter_id, number, date, date_precision)
select id, 1, date '2027-02-01', 'month' from public.chapters where slug = 'read-upstream-parents'
on conflict (chapter_id, number) do nothing;
