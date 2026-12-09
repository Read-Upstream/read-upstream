-- One page per meeting: place, start time and host per meeting, RSVPs, and
-- questions members add before the meeting. Server-only (service role), like 0004.

alter table public.meetings add column if not exists place text check (place is null or length(place) <= 160);
alter table public.meetings add column if not exists start_time text check (start_time is null or length(start_time) <= 20);
alter table public.meetings add column if not exists host_id uuid references public.people on delete set null;

create table if not exists public.rsvps (
  meeting_id uuid not null references public.meetings on delete cascade,
  person_id uuid not null references public.people on delete cascade,
  answer text not null check (answer in ('yes', 'maybe', 'no')),
  guests int not null default 0 check (guests between 0 and 10),
  updated_at timestamptz not null default now(),
  primary key (meeting_id, person_id)
);

create table if not exists public.meeting_questions (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.meetings on delete cascade,
  person_id uuid references public.people on delete set null,
  body text not null check (length(body) between 1 and 300),
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists meeting_questions_meeting on public.meeting_questions (meeting_id, created_at);

alter table public.rsvps enable row level security;
alter table public.meeting_questions enable row level security;
revoke all on public.rsvps, public.meeting_questions from anon, authenticated;
