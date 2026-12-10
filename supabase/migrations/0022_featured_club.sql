-- A featured club gets a banner across the whole site for the two days before
-- each of its sessions and on the day itself, linking to that session's page.
-- Read Upstream Parents Book Club is the first.
alter table public.chapters add column if not exists featured boolean not null default false;
update public.chapters set featured = true where slug = 'read-upstream-parents';
