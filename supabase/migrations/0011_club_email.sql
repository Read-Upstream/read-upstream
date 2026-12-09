-- Club emails: an organizer emails the club's members from the site (through Resend).
-- Replies go to the organizer's own inbox (Reply-To). Server-only (service role).

alter table public.people add column if not exists club_emails boolean not null default true;

create table if not exists public.club_emails (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.chapters on delete cascade,
  sender_id uuid references public.people on delete set null,
  subject text not null check (length(subject) between 1 and 150),
  body text not null check (length(body) between 1 and 5000),
  recipients int not null default 0,
  sent_at timestamptz not null default now()
);
create index if not exists club_emails_chapter on public.club_emails (chapter_id, sent_at desc);

alter table public.club_emails enable row level security;
revoke all on public.club_emails from anon, authenticated;
