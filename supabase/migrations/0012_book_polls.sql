-- "Help us choose" (book page module P14): anyone puts two to four candidate books side by side and sends
-- their club a link to vote. No accounts: one vote per browser (a random cookie id). Server-only tables.

create table if not exists public.book_polls (
  id text primary key check (id ~ '^[A-Za-z0-9_-]{6,16}$'),
  title text check (title is null or length(title) <= 80),
  slugs text[] not null check (array_length(slugs, 1) between 2 and 4),
  creator_ip_hash text,
  created_at timestamptz not null default now()
);
create index if not exists book_polls_creator_recent on public.book_polls (creator_ip_hash, created_at);

create table if not exists public.book_poll_votes (
  poll_id text not null references public.book_polls on delete cascade,
  voter text not null check (length(voter) between 8 and 64),
  slug text not null,
  created_at timestamptz not null default now(),
  primary key (poll_id, voter)
);

alter table public.book_polls enable row level security;
alter table public.book_poll_votes enable row level security;
revoke all on public.book_polls, public.book_poll_votes from anon, authenticated;
