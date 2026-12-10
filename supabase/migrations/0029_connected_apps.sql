-- Connected apps: a member links another app they use (see docs/connected-apps.md)
-- and their own reading activity is sent to it. Server-only (service role).

create table if not exists public.connections (
  person_id uuid not null references public.people on delete cascade,
  app text not null check (app ~ '^[a-z0-9-]{1,40}$'),
  token_enc text not null,                 -- AES-256-GCM, key derived from the app's client secret
  account_label text check (account_label is null or length(account_label) <= 120),
  topics text[] not null default array['clubs', 'books', 'meetings', 'hosting', 'marathons'],
  clubs_off uuid[] not null default '{}',
  status text not null default 'active' check (status in ('active', 'needs_reconnect')),
  connected_at timestamptz not null default now(),
  backfilled_at timestamptz,
  delivering_until timestamptz,            -- one sender at a time per link
  primary key (person_id, app)
);

create table if not exists public.connection_events (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.people on delete cascade,
  app text not null,
  type text not null,
  dedupe text,                             -- same key = same fact, sent once
  payload jsonb not null,
  status text not null default 'pending' check (status in ('pending', 'sent', 'failed')),
  attempts int not null default 0,
  next_attempt_at timestamptz not null default now(),
  last_error text,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
create unique index if not exists connection_events_dedupe on public.connection_events (person_id, app, dedupe) where dedupe is not null;
create index if not exists connection_events_person on public.connection_events (person_id, app, created_at desc);
create index if not exists connection_events_pending on public.connection_events (next_attempt_at) where status = 'pending';

alter table public.connections enable row level security;
alter table public.connection_events enable row level security;
revoke all on public.connections, public.connection_events from anon, authenticated;
