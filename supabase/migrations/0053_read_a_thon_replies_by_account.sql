-- A reply to a read-a-thon invite made while signed in remembers the account, so the apps that member connected
-- hear when the organizer sets, changes or cancels the date (docs/connected-apps.md). Replies made signed out
-- stay without one. Nobody sees it: not families, and not the organizer.
alter table public.marathon_responses add column if not exists person_id uuid references public.people on delete set null;
create index if not exists marathon_responses_person on public.marathon_responses (person_id) where person_id is not null;
