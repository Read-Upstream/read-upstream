-- Tie a reading marathon to the account that organizes it, so it shows on that
-- person's My Events page and opens without the private link while they're signed
-- in. Set when a signed-in person creates one, or opens its organizer link.
alter table public.marathon_events add column if not exists organizer_id uuid references public.people on delete set null;
create index if not exists marathon_events_organizer on public.marathon_events (organizer_id);
