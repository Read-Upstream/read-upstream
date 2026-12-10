-- Jordan, 10 Dec: organizers choose whether the club page encourages members to invite people
-- (the "Invite someone" card). On by default, as before.
alter table public.chapters add column if not exists invite_prompt boolean not null default true;
