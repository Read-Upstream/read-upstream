-- Spin the wheel (Jordan, 14 Dec, from David Evans's family book club, running since 2000): only members at the
-- meeting who haven't picked yet this time around go on the wheel, and whoever it lands on chooses the next book.
-- Once every member has had a turn, everyone goes back on. A wheel pick is a pick_rounds row with method 'wheel'
-- and one book; who was on the wheel is kept in odds. Maths: src/lib/pick-math.ts (wheelEntrants).
alter table public.chapters drop constraint if exists chapters_book_picking_check;
alter table public.chapters add constraint chapters_book_picking_check check (book_picking in ('organizer', 'vote', 'group', 'turns', 'wheel'));

alter table public.pick_rounds add column if not exists method text not null default 'turns';
alter table public.pick_rounds drop constraint if exists pick_rounds_method_check;
alter table public.pick_rounds add constraint pick_rounds_method_check check (method in ('turns', 'wheel'));

-- David's club norm, a club setting: come even if you didn't finish the book; spoilers are allowed.
alter table public.chapters add column if not exists spoilers_ok boolean not null default false;
