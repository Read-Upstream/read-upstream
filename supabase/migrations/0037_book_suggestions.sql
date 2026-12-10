-- Jordan, 10 Dec: readers can suggest a change to any book page without a GitHub account.
-- Suggestions are stored here and emailed to the editors; fixes ship as new guide versions.
create table if not exists public.book_suggestions (
  id uuid primary key default gen_random_uuid(),
  book_slug text not null check (length(book_slug) <= 200),
  book_title text not null check (length(book_title) <= 300),
  section text not null check (length(section) <= 60),
  body text not null check (length(body) between 1 and 2000),
  name text check (length(name) <= 80),
  email text check (length(email) <= 254),
  person_id uuid references public.people(id) on delete set null,
  ip_hash text not null,
  status text not null default 'open' check (status in ('open', 'done', 'declined')),
  created_at timestamptz not null default now()
);
create index if not exists book_suggestions_ip_recent on public.book_suggestions (ip_hash, created_at);
create index if not exists book_suggestions_book on public.book_suggestions (book_slug, created_at desc);
alter table public.book_suggestions enable row level security;
revoke all on public.book_suggestions from anon, authenticated;
