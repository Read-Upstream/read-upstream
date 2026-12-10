-- A third way to choose the next book: the club discusses and decides as a group.
alter table public.chapters drop constraint if exists chapters_book_picking_check;
alter table public.chapters add constraint chapters_book_picking_check check (book_picking in ('organizer', 'vote', 'group'));

-- Dad Book Club, Provo picks its next book together at each meeting, with no vote.
update public.chapters set book_picking = 'group' where slug = 'provo-dads';
