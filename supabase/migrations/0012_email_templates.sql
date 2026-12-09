-- Club email templates and automatic sends.
-- chapters.auto_emails: which automatic emails are on, e.g. {"announce": true, "recap": true, "welcome": false}.
-- chapters.auto_sender_id: the organizer they come from (replies go to them).
alter table public.chapters add column if not exists auto_emails jsonb not null default '{}'::jsonb;
alter table public.chapters add column if not exists auto_sender_id uuid references public.people on delete set null;

-- What each club email was, so an automatic one never repeats a manual one.
alter table public.club_emails add column if not exists kind text not null default 'manual'
  check (kind in ('manual', 'announce', 'details', 'recap', 'welcome', 'vote_open', 'picked'));
alter table public.club_emails add column if not exists meeting_id uuid references public.meetings on delete cascade;
alter table public.club_emails add column if not exists to_person uuid references public.people on delete cascade;
create index if not exists club_emails_kind on public.club_emails (chapter_id, kind, meeting_id);
