-- Vote weight for book picks (Jordan, 12 Dec): coming to a meeting is half credit, finishing the book the other half.
-- A member's own review already says whether they finished (member_reviews.finished); this lets the organizer or host
-- tick it too, in the meeting's Who came. Either one counts. See src/lib/pick-math.ts.
alter table public.attendance add column if not exists finished boolean not null default false;
