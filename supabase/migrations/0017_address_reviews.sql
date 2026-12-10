-- Street addresses for in-person clubs, shown to members only.
-- chapters has column-level grants (0001, 0003), so these new columns are not
-- readable with the public key: only the server, with the service role, sees them.
alter table public.chapters add column if not exists address text check (address is null or length(address) <= 300);
alter table public.chapters add column if not exists lat double precision;
alter table public.chapters add column if not exists lng double precision;

-- A meeting somewhere other than the usual address (a host's house, say).
-- A table of its own because meetings is publicly readable.
create table if not exists public.meeting_addresses (
  meeting_id uuid primary key references public.meetings on delete cascade,
  address text not null check (length(address) <= 300),
  lat double precision,
  lng double precision,
  updated_at timestamptz not null default now()
);
alter table public.meeting_addresses enable row level security;
revoke all on public.meeting_addresses from anon, authenticated;

-- Town-level pins for the homepage map until each organizer picks an exact address.
update public.chapters set lat = 40.2338, lng = -111.6585, founded = coalesce(founded, '2026-11-01')
  where slug = 'provo-dads' and lat is null;
update public.chapters set lat = 36.3729, lng = -94.2088
  where slug = 'bentonville-readers' and lat is null;

-- Who sees a member's take on the book: their club only (as before), everyone
-- with their name, or everyone without it.
alter table public.member_reviews add column if not exists shown text not null default 'members';
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'member_reviews_shown_check') then
    alter table public.member_reviews add constraint member_reviews_shown_check check (shown in ('members', 'name', 'anonymous'));
  end if;
end
$$;

-- The second Provo page (provo-dads-2): everything on it was moved to
-- provo-dads in 0015. Jordan asked for it to be deleted. /c/provo-dads-2 keeps
-- redirecting to /c/provo-dads.
delete from public.chapters where slug = 'provo-dads-2'
  and exists (select 1 from public.chapters where slug = 'provo-dads');
