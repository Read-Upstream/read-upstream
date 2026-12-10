-- Book clubs choose how their times show: "8 PM" (12h, default) or "20:00" (24h).
-- Read-a-thon invites keep the same choice in marathon_events.details.timeFormat.
alter table public.chapters add column if not exists time_format text not null default '12h' check (time_format in ('12h', '24h'));
grant select (time_format) on public.chapters to anon, authenticated;
