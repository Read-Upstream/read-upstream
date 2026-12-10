-- Keep the shared pages (What clubs are reading, the homepage map, the club books in the
-- catalog, the public API) organic (Jordan, 10 Dec). A club's own page always shows what
-- the club chooses; this only decides what the rest of the site borrows from it.
--
-- shared_status:
--   auto      a new club. On the shared pages once it has held a meeting here that 3 or
--             more people finished and rated.
--   approved  every club from before this change: stays as it was.
alter table public.chapters add column if not exists shared_status text not null default 'auto';
alter table public.chapters drop constraint if exists chapters_shared_status_check;
alter table public.chapters add constraint chapters_shared_status_check check (shared_status in ('auto', 'approved'));
update public.chapters set shared_status = 'approved' where created_at < now();
