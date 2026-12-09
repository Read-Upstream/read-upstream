-- A short address a club picks for itself: readupstream.org/<short_name>.
alter table public.chapters add column if not exists short_name text
  check (short_name is null or short_name ~ '^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$');
create unique index if not exists chapters_short_name on public.chapters (short_name) where short_name is not null;
