-- Email: password reset links and meeting reminders (sent through Resend).
-- Server-only (service role).

alter table public.people add column if not exists email_reminders boolean not null default true;

create table if not exists public.password_resets (
  token_hash text primary key,          -- sha256 of the emailed token
  person_id uuid not null references public.people on delete cascade,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists password_resets_person on public.password_resets (person_id, created_at desc);

-- One row per reminder sent, so a reminder never goes out twice.
create table if not exists public.reminder_log (
  meeting_id uuid not null references public.meetings on delete cascade,
  person_id uuid not null references public.people on delete cascade,
  kind text not null check (kind in ('two_days')),
  sent_at timestamptz not null default now(),
  primary key (meeting_id, person_id, kind)
);

alter table public.password_resets enable row level security;
alter table public.reminder_log enable row level security;
revoke all on public.password_resets, public.reminder_log from anon, authenticated;
