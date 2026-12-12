-- Jordan, 12 Dec: an organizer can open their club to new members. Anyone with an account can then join from the
-- club page (Join and RSVP) without an invite link, and the club is listed under "Taking new members" at the bottom
-- of the Book Clubs page. Off by default.
alter table public.chapters add column if not exists open_join boolean not null default false;
grant select (open_join) on public.chapters to anon, authenticated;

-- The featured club's announcement bar under the header can be switched off by its organizer. On by default.
alter table public.chapters add column if not exists banner_on boolean not null default true;

-- 21st Century Parenting Book Club was already open to every account (OPEN_CLUBS); it takes new members.
update public.chapters set open_join = true where slug = 'read-upstream-parents';
