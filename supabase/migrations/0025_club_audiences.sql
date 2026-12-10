-- Who each club is for, as shown by its icon and tag on the homepage and /clubs (Jordan, 10 Dec):
-- the Bentonville and Provo clubs are Dads, the virtual 21st Century Parenting Book Club is Parents.
-- Replaces the 'adults' set in 0021. Changes nothing else about either club.
update public.chapters set audience = 'dads' where slug in ('bentonville-readers', 'provo-dads');
update public.chapters set audience = 'parents' where slug = 'read-upstream-parents';
