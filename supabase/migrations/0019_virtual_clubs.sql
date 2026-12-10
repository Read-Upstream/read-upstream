-- Online (virtual) clubs. A club meets either in person or online, never both.
-- Online clubs keep a video call link that only members see, and a time zone so
-- every member sees the meeting in their own local time. A meeting can swap in a
-- different link for that one meeting.

alter table public.chapters add column if not exists virtual boolean not null default false;
alter table public.chapters add column if not exists video_url text
  check (video_url is null or (length(video_url) <= 500 and video_url ~* '^https://'));
alter table public.chapters add column if not exists time_zone text
  check (time_zone is null or length(time_zone) <= 64);
alter table public.meetings add column if not exists video_url text
  check (video_url is null or (length(video_url) <= 500 and video_url ~* '^https://'));

-- Public: whether a club meets online, and its time zone. The link stays private.
grant select (virtual, time_zone) on public.chapters to anon, authenticated;
