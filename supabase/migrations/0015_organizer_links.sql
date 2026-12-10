-- New private organizer links for Dad Book Club, Provo and Man Book Club,
-- Bentonville. Only the sha256 of each key is stored; the links themselves
-- were given to Jordan privately. Opening a link while signed in makes that
-- account an organizer of the club, so they can sign in from anywhere after.
update public.chapters set organizer_key_hash = 'c2fd49205bf3b67ab51da042f540c92ecb080da8860acb649fd851512e031537' where slug = 'provo-dads';
update public.chapters set organizer_key_hash = '716850b092c33b322af8f9fa8e60e7db950229d8bd322d6f880da4647fa9318b' where slug = 'bentonville-readers';

-- A second Provo page (provo-dads-2) was made through "Bring your club".
-- Jordan chose to keep /c/provo-dads. Move anything people added on the
-- copy across, then take the copy off the network page. The site redirects
-- /c/provo-dads-2 to /c/provo-dads.
do $$
declare
  keep uuid := (select id from public.chapters where slug = 'provo-dads');
  dup uuid := (select id from public.chapters where slug = 'provo-dads-2');
begin
  if keep is null or dup is null then
    return;
  end if;

  insert into public.memberships (chapter_id, person_id, role, joined_at)
    select keep, person_id, role, joined_at from public.memberships where chapter_id = dup
    on conflict (chapter_id, person_id) do nothing;

  update public.proposals set chapter_id = keep where chapter_id = dup;

  -- RSVPs and questions follow the meeting with the same number.
  insert into public.rsvps (meeting_id, person_id, answer, guests, updated_at)
    select k.id, r.person_id, r.answer, r.guests, r.updated_at
    from public.rsvps r
    join public.meetings d on d.id = r.meeting_id and d.chapter_id = dup
    join public.meetings k on k.chapter_id = keep and k.number = d.number
    on conflict (meeting_id, person_id) do nothing;

  update public.meeting_questions q set meeting_id = k.id
    from public.meetings d, public.meetings k
    where q.meeting_id = d.id and d.chapter_id = dup and k.chapter_id = keep and k.number = d.number;

  update public.chapters set listed = false where id = dup;
end
$$;
