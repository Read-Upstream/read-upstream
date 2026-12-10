-- Open Library facts for books clubs add that aren't on any best-book list yet (src/lib/club-books.ts).
-- Keyed by the normalised title (titleKey). Filled in the background; safe to empty at any time.
create table if not exists public.book_lookups (
  key text primary key check (length(key) between 1 and 120),
  found boolean not null default false,
  ol_work text,
  year integer,
  pages integer,
  cover_id bigint,
  subjects text[],
  looked_up_at timestamptz not null default now()
);
alter table public.book_lookups enable row level security;
revoke all on public.book_lookups from anon, authenticated;
