-- Weekly switch-up picks: the club's target reading mix by type of book.
-- Member proposals: optional cap on open proposals per member (null = no limit).

alter table public.chapters add column if not exists mix jsonb;
alter table public.chapters add column if not exists proposal_cap int default 5;
alter table public.chapters drop constraint if exists chapters_proposal_cap_check;
alter table public.chapters add constraint chapters_proposal_cap_check check (proposal_cap is null or proposal_cap between 1 and 50);
