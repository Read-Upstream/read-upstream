-- The member list on a club page (Jordan, 12 Dec): signed-in members of a club see who else is in it. Each person
-- chooses how their name shows there and everywhere else their clubs see it: as typed (the default, what members
-- already saw on RSVPs and proposals), or first name and last initial. Visitors see only the count.
alter table public.people add column if not exists last_initial boolean not null default false;
