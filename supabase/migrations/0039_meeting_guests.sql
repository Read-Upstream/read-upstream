-- Jordan, 10 Dec: an organizer can record a meeting that happened before the club was on Read Upstream and
-- say who came, including people who haven't joined yet. Those people are kept here by name (and email,
-- when the organizer has it). When someone with that email joins the club, the meeting counts as attended
-- for them (src/lib/meetings.ts claimGuestSpots) and their row here goes.
-- Server-only (service role), like 0008.

create table if not exists public.meeting_guests (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.meetings on delete cascade,
  name text not null check (length(name) between 1 and 80),
  email text check (email is null or length(email) <= 254),
  created_at timestamptz not null default now()
);
create index if not exists meeting_guests_meeting on public.meeting_guests (meeting_id);
create index if not exists meeting_guests_email on public.meeting_guests (lower(email));

alter table public.meeting_guests enable row level security;
revoke all on public.meeting_guests from anon, authenticated;
