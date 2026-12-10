-- Developer platform (docs/api.md): apps register themselves, members approve
-- them on Read Upstream (OAuth 2.0 + PKCE), apps call /api/v1 and get webhooks.
-- Server-only (service role).

create table if not exists public.api_apps (
  id uuid primary key default gen_random_uuid(),
  client_id text unique not null,
  secret_enc text not null,                -- AES-256-GCM; also signs webhooks
  owner_id uuid not null references public.people on delete cascade,
  name text not null check (length(name) between 2 and 60),
  homepage text check (homepage is null or length(homepage) <= 300),
  description text check (description is null or length(description) <= 300),
  redirect_uris text[] not null default '{}',
  webhook_url text check (webhook_url is null or length(webhook_url) <= 300),
  disabled boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists api_apps_owner on public.api_apps (owner_id);

create table if not exists public.api_codes (
  code_hash text primary key,
  app_id uuid not null references public.api_apps on delete cascade,
  person_id uuid not null references public.people on delete cascade,
  scopes text[] not null,
  redirect_uri text not null,
  code_challenge text not null,
  expires_at timestamptz not null,
  used_at timestamptz
);

create table if not exists public.api_grants (
  id uuid primary key default gen_random_uuid(),
  app_id uuid not null references public.api_apps on delete cascade,
  person_id uuid not null references public.people on delete cascade,
  scopes text[] not null,
  token_hash text unique not null,
  clubs_off uuid[] not null default '{}',
  delivering_until timestamptz,
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  revoked_at timestamptz
);
create index if not exists api_grants_person on public.api_grants (person_id) where revoked_at is null;
create index if not exists api_grants_app on public.api_grants (app_id) where revoked_at is null;

-- Fixed one-minute windows. Returns the count after this hit.
create table if not exists public.api_hits (
  key text not null,
  minute timestamptz not null,
  n int not null default 0,
  primary key (key, minute)
);
create or replace function public.api_hit(k text) returns int
language sql as $$
  insert into public.api_hits (key, minute, n) values (k, date_trunc('minute', now()), 1)
  on conflict (key, minute) do update set n = public.api_hits.n + 1
  returning n;
$$;

alter table public.api_apps enable row level security;
alter table public.api_codes enable row level security;
alter table public.api_grants enable row level security;
alter table public.api_hits enable row level security;
revoke all on public.api_apps, public.api_codes, public.api_grants, public.api_hits from anon, authenticated;
revoke all on function public.api_hit(text) from anon, authenticated, public;
