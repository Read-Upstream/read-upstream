-- Read-aloud marathon invites: an organizer proposes a marathon (book, date
-- options, place, overnight, chaperones...), shares a link, and families reply.
-- Written and read only by the website's server (service role). Contact details
-- in replies are shown to the organizer only.

create table if not exists public.marathon_events (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null check (slug ~ '^[a-z0-9-]{3,80}$'),
  marathon_id text not null,
  details jsonb not null,            -- what the public invite shows
  private jsonb not null default '{}'::jsonb, -- street address, organizer email
  final_date text,                   -- ISO date once the organizer sets it
  organizer_key_hash text not null,  -- sha256 of the private organizer key
  creator_ip_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists marathon_events_creator_recent on public.marathon_events (creator_ip_hash, created_at);

create table if not exists public.marathon_responses (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.marathon_events on delete cascade,
  name text not null check (length(name) between 1 and 80),
  contact text not null check (length(contact) between 3 and 254),
  adults int not null default 1 check (adults between 0 and 20),
  kids jsonb not null default '[]'::jsonb,   -- [{ "name": first name, "strength": 1-5 }]
  dates jsonb not null default '{}'::jsonb,  -- { "2027-01-01": "yes" | "maybe" | "no" }
  helps text[] not null default '{}',
  food_needs text check (food_needs is null or length(food_needs) <= 200),
  note text check (note is null or length(note) <= 500),
  ip_hash text,
  created_at timestamptz not null default now()
);
create index if not exists marathon_responses_event on public.marathon_responses (event_id, created_at);

alter table public.marathon_events enable row level security;
alter table public.marathon_responses enable row level security;
revoke all on public.marathon_events, public.marathon_responses from anon, authenticated;
