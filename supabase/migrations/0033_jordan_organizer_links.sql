-- Jordan organizes Dad Book Club, Provo, the 21st Century Parenting Book Club and
-- the two Sundance read-a-thons, but his account wasn't linked to all of them (the
-- clubs and read-a-thons were set up by migrations, and the link only forms when an
-- organizer link is opened while signed in). Link them so the organizer dashboard
-- and My Events show them. Matches his account by name, oldest first.
do $$
declare
  jordan uuid := (select id from public.people where name = 'Jordan Clive' order by created_at limit 1);
begin
  if jordan is null then
    return;
  end if;

  insert into public.memberships (chapter_id, person_id, role)
    select c.id, jordan, 'organizer' from public.chapters c
    where c.slug in ('provo-dads', 'read-upstream-parents')
  on conflict (chapter_id, person_id) do update set role = 'organizer';

  update public.marathon_events set organizer_id = jordan
  where slug in ('provo-canyon-ward-book-of-mormon', 'christmas-carol-sundance-ba6f1a') and organizer_id is null;
end
$$;
