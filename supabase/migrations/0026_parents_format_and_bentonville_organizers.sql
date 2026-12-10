-- 21st Century Parenting Book Club: no "How a meeting runs" yet. Jordan will
-- decide the format once he knows how many people sign up. An empty list hides
-- the section on the club page.
update public.chapters set format = '{}' where slug = 'read-upstream-parents';

-- Jordan doesn't organize Man Book Club, Bentonville (Micah does). Opening its
-- organizer link while signed in would have made his account an organizer there.
delete from public.memberships m
using public.chapters c, public.people p
where m.chapter_id = c.id and m.person_id = p.id
  and c.slug = 'bentonville-readers' and p.name = 'Jordan Clive' and m.role = 'organizer';
