-- Clubs are run from an account now, not a private organizer link (Jordan, 12 Dec). So that nobody loses access,
-- make each existing account an organizer of every club whose organizer email is that account's email.
-- Old organizer links still open once more: signed in, they tie the club to that account too.
insert into public.memberships (chapter_id, person_id, role)
  select c.id, p.id, 'organizer'
  from public.chapters c
  join public.people p on lower(p.email) = lower(c.organizer_email)
  where c.organizer_email is not null
on conflict (chapter_id, person_id) do update set role = 'organizer';
