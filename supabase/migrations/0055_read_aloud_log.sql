-- A member's own read-aloud log (docs/api.md, /me/read-alouds): which book, which day, how many minutes. Typed by the
-- member, or added by an app they approved for readalouds:write. It holds nothing about who listened, not even how many.
-- Server-only (service role). Entries go when the member's account goes; an app going leaves them in place.
create table if not exists public.read_alouds (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.people on delete cascade,
  date date not null,
  minutes int check (minutes is null or minutes between 1 and 1440),
  title text not null check (length(title) between 1 and 300),
  author text check (author is null or length(author) between 1 and 200),
  slug text,                                -- the catalog book, when title and author match one
  app_id uuid references public.api_apps on delete set null,   -- null: the member typed it
  app_key text check (app_key is null or length(app_key) <= 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (person_id, app_id, app_key)       -- the same key again updates the entry
);
create index if not exists read_alouds_person on public.read_alouds (person_id, date desc);
create index if not exists read_alouds_app on public.read_alouds (app_id);

alter table public.read_alouds enable row level security;
revoke all on public.read_alouds from anon, authenticated;
