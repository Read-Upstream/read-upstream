-- Member accounts, memberships, invites and book proposals.
-- Passwords live in Supabase Auth (auth.users). Everything here is written and
-- read only by the website's server (service role); the public key sees none of it.

create table if not exists public.people (
  id uuid primary key,               -- = auth.users.id
  email text unique not null check (length(email) <= 254),
  name text not null check (length(name) between 1 and 80),
  created_at timestamptz not null default now()
);

create table if not exists public.sessions (
  token_hash text primary key,       -- sha256 of the cookie value
  person_id uuid not null references public.people on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists sessions_person on public.sessions (person_id);

create table if not exists public.memberships (
  chapter_id uuid not null references public.chapters on delete cascade,
  person_id uuid not null references public.people on delete cascade,
  role text not null default 'member' check (role in ('organizer', 'member')),
  joined_at timestamptz not null default now(),
  primary key (chapter_id, person_id)
);
create index if not exists memberships_person on public.memberships (person_id);

create table if not exists public.proposals (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.chapters on delete cascade,
  person_id uuid references public.people on delete set null,
  title text not null check (length(title) between 1 and 200),
  author text check (author is null or length(author) <= 120),
  cover_url text,
  note text check (note is null or length(note) <= 280),
  status text not null default 'open' check (status in ('open', 'picked', 'removed')),
  created_at timestamptz not null default now()
);
create index if not exists proposals_chapter on public.proposals (chapter_id, created_at desc);

alter table public.chapters add column if not exists invite_code text;
update public.chapters set invite_code = encode(gen_random_bytes(6), 'hex') where invite_code is null;
alter table public.chapters alter column invite_code set default encode(gen_random_bytes(6), 'hex');
alter table public.chapters alter column invite_code set not null;
alter table public.chapters add column if not exists who_can_invite text not null default 'organizers';
alter table public.chapters drop constraint if exists chapters_who_can_invite_check;
alter table public.chapters add constraint chapters_who_can_invite_check
  check (who_can_invite in ('organizers', 'members'));

alter table public.people enable row level security;
alter table public.sessions enable row level security;
alter table public.memberships enable row level security;
alter table public.proposals enable row level security;
revoke all on public.people, public.sessions, public.memberships, public.proposals from anon, authenticated;

-- The public column list on chapters is unchanged: invite_code stays private.
