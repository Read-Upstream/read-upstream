-- Read Upstream: schema and security.
-- The website's server talks to Supabase with the service role key (server only).
-- The public (anon) key can read chapters, meetings, notes and results, and nothing else.

create extension if not exists pgcrypto;

create table if not exists public.chapters (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null check (slug ~ '^[a-z0-9-]{2,60}$'),
  name text not null,
  place text,
  schedule text,
  meeting_time text,
  criteria text[] not null default '{}',
  format text[] not null default '{}',
  -- shared at the meeting so phones can fill in the record; never exposed publicly
  record_key text not null default encode(gen_random_bytes(8), 'hex'),
  created_at timestamptz not null default now()
);

create table if not exists public.meetings (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.chapters on delete cascade,
  number int not null check (number > 0),
  date date not null,
  book_title text,
  book_author text,
  book_cover_url text,
  created_at timestamptz not null default now(),
  unique (chapter_id, number)
);

-- One row per phone, never a name.
create table if not exists public.ratings (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.meetings on delete cascade,
  device_id text not null check (length(device_id) <= 64),
  finished boolean not null,
  stars int check (stars between 1 and 5),
  updated_at timestamptz not null default now(),
  unique (meeting_id, device_id)
);

create table if not exists public.meeting_notes (
  meeting_id uuid primary key references public.meetings on delete cascade,
  questions text[] not null default '{}',
  who_should_read text,
  books_mentioned text[] not null default '{}',
  next_book_title text,
  next_date date,
  updated_at timestamptz not null default now()
);

create table if not exists public.interest (
  id uuid primary key default gen_random_uuid(),
  zip text not null check (zip ~ '^[0-9]{5}$'),
  email text not null check (length(email) <= 254),
  wants text not null default 'either' check (wants in ('adults', 'kids', 'either')),
  intent text not null default 'join' check (intent in ('join', 'start')),
  ip_hash text,
  created_at timestamptz not null default now(),
  unique (email, zip)
);
create index if not exists interest_ip_recent on public.interest (ip_hash, created_at);

-- Row Level Security: on everywhere. Writes happen only through the server (service role bypasses RLS).
alter table public.chapters enable row level security;
alter table public.meetings enable row level security;
alter table public.ratings enable row level security;
alter table public.meeting_notes enable row level security;
alter table public.interest enable row level security;

drop policy if exists "public read chapters" on public.chapters;
create policy "public read chapters" on public.chapters for select to anon, authenticated using (true);
drop policy if exists "public read meetings" on public.meetings;
create policy "public read meetings" on public.meetings for select to anon, authenticated using (true);
drop policy if exists "public read notes" on public.meeting_notes;
create policy "public read notes" on public.meeting_notes for select to anon, authenticated using (true);
-- ratings and interest: no policies, so the public key can neither read nor write them.

-- Hide the record key column from the public key.
revoke select on public.chapters from anon, authenticated;
grant select (id, slug, name, place, schedule, meeting_time, criteria, format, created_at)
  on public.chapters to anon, authenticated;
revoke insert, update, delete on all tables in schema public from anon, authenticated;

-- Per-meeting results. The average only appears once at least 3 people finished.
create or replace view public.meeting_results as
select
  m.id as meeting_id,
  count(r.id)::int as members_rated,
  count(r.id) filter (where r.finished and r.stars is not null)::int as finished_count,
  case
    when count(r.id) filter (where r.finished and r.stars is not null) >= 3
    then round(avg(r.stars) filter (where r.finished and r.stars is not null))::int
  end as avg_stars
from public.meetings m
left join public.ratings r on r.meeting_id = m.id
group by m.id;

grant select on public.meeting_results to anon, authenticated;

-- Area pooling for interest sign-ups (run in the SQL editor; not exposed publicly).
create or replace view public.interest_by_area
with (security_invoker = true) as
select left(zip, 3) as area, count(*) as people,
       count(*) filter (where intent = 'start') as want_to_start,
       count(*) filter (where wants = 'kids') as for_kids,
       min(created_at) as first_signup, max(created_at) as last_signup
from public.interest
group by left(zip, 3)
order by people desc;
revoke all on public.interest_by_area from anon, authenticated;
