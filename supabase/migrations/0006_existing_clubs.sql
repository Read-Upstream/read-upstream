-- Clubs that already meet ("Bring your club"): keep the month they started,
-- paste in past books (some with only a month or year, or no date at all),
-- and the club's own past ratings.

alter table public.chapters add column if not exists founded date;
alter table public.chapters add column if not exists existing_club boolean not null default false;
grant select (founded) on public.chapters to anon, authenticated;

-- How precise a meeting's date is. 'none' means the club didn't record a date:
-- the stored date only keeps the order and is never shown.
alter table public.meetings add column if not exists date_precision text not null default 'day';
alter table public.meetings drop constraint if exists meetings_date_precision_check;
alter table public.meetings add constraint meetings_date_precision_check
  check (date_precision in ('day', 'month', 'year', 'none'));
-- The club's own rating from before it moved here (e.g. 4.5), shown when no members rated it here.
alter table public.meetings add column if not exists club_rating numeric(2,1)
  check (club_rating is null or (club_rating >= 1 and club_rating <= 5));
-- Pasted in from the club's old list (can be replaced while it has no record).
alter table public.meetings add column if not exists imported boolean not null default false;

-- Show the club on "What clubs are reading" (/clubs). Organizers can switch it off.
alter table public.chapters add column if not exists listed boolean not null default true;
