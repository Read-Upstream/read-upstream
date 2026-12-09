-- Book voting (a club setting), attendance, and member reviews tied to accounts.
-- Server-only (service role), like 0004 and 0007.

alter table public.chapters add column if not exists book_picking text not null default 'organizer';
alter table public.chapters drop constraint if exists chapters_book_picking_check;
alter table public.chapters add constraint chapters_book_picking_check check (book_picking in ('organizer', 'vote'));

create table if not exists public.proposal_votes (
  proposal_id uuid not null references public.proposals on delete cascade,
  person_id uuid not null references public.people on delete cascade,
  created_at timestamptz not null default now(),
  primary key (proposal_id, person_id)
);

create table if not exists public.attendance (
  meeting_id uuid not null references public.meetings on delete cascade,
  person_id uuid not null references public.people on delete cascade,
  marked_at timestamptz not null default now(),
  primary key (meeting_id, person_id)
);
create index if not exists attendance_person on public.attendance (person_id);

create table if not exists public.member_reviews (
  meeting_id uuid not null references public.meetings on delete cascade,
  person_id uuid not null references public.people on delete cascade,
  finished boolean not null,
  stars int check (stars between 1 and 5),
  review text check (review is null or length(review) <= 600),
  updated_at timestamptz not null default now(),
  primary key (meeting_id, person_id)
);
create index if not exists member_reviews_person on public.member_reviews (person_id);

alter table public.proposal_votes enable row level security;
alter table public.attendance enable row level security;
alter table public.member_reviews enable row level security;
revoke all on public.proposal_votes, public.attendance, public.member_reviews from anon, authenticated;

-- book_picking is not secret; add it to the public column grant from 0003.
grant select (book_picking) on public.chapters to anon, authenticated;
