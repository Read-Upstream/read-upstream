-- Jordan, 12 Dec: in Dad Book Club, Jordan proposed the options after the club's first meeting (before the club used
-- weighted representation voting here). Recorded as a finished pick with no books, so it counts in the proposer
-- rotation (src/lib/pick-math.ts proposerOrder) and Jordan isn't first in line tonight. The pick page lists only picks
-- with books, so this one shows in the table's "Proposed" count, not as a result.
-- Jordan is found as the club's organizer named Jordan; nothing is added if that account or the club isn't there, or
-- if a pick by Jordan is already recorded.
insert into public.pick_rounds (chapter_id, proposer_id, status, created_at, closed_at, meeting_number)
select c.id, p.id, 'closed', (m.date::timestamp + interval '1 day') at time zone 'UTC', (m.date::timestamp + interval '1 day') at time zone 'UTC', m.number + 1
from public.chapters c
join public.memberships ms on ms.chapter_id = c.id and ms.role = 'organizer'
join public.people p on p.id = ms.person_id and p.name ilike 'Jordan%'
join lateral (
  select number, date from public.meetings where chapter_id = c.id and date <> '9999-12-31' order by number limit 1
) m on true
where c.slug = 'provo-dads'
  and not exists (select 1 from public.pick_rounds r where r.chapter_id = c.id and r.proposer_id = p.id)
limit 1;
