-- Book picks by turns (Jordan, 12 Dec, from David Evans's method): one member proposes three books, everyone votes
-- for a first choice (+1) and a last choice (-1), and each vote counts by how often that member comes to meetings.
-- Who proposes next is drawn the same way, from who came to the latest meeting. A club can limit book length in pages
-- or audiobook hours, either letting one of the three run over or as a hard cap. Voting closes 6 hours after the
-- next meeting starts. Votes are open: members see who voted for what, with each vote's weight (Jordan,
-- 12 Dec: with weighted votes, hiding them would be pointless). Replaces the club's SurveyMonkey. Server-only (service role), like 0004 and 0008.
-- Maths: src/lib/pick-math.ts. Reads and writes: src/lib/picks.ts.

alter table public.chapters drop constraint if exists chapters_book_picking_check;
alter table public.chapters add constraint chapters_book_picking_check check (book_picking in ('organizer', 'vote', 'group', 'turns'));

alter table public.chapters add column if not exists pick_measure text not null default 'pages';
alter table public.chapters drop constraint if exists chapters_pick_measure_check;
alter table public.chapters add constraint chapters_pick_measure_check check (pick_measure in ('pages', 'hours'));
-- Longest a book may be (pages, or audiobook hours); null = no limit.
alter table public.chapters add column if not exists pick_limit numeric;
alter table public.chapters drop constraint if exists chapters_pick_limit_check;
alter table public.chapters add constraint chapters_pick_limit_check check (pick_limit is null or (pick_limit > 0 and pick_limit <= 5000));
-- 'one-long': one of the three may run over the limit; 'hard': none may.
alter table public.chapters add column if not exists pick_length_rule text not null default 'one-long';
alter table public.chapters drop constraint if exists chapters_pick_length_rule_check;
alter table public.chapters add constraint chapters_pick_length_rule_check check (pick_length_rule in ('one-long', 'hard'));
-- Days voting stays open when there is no dated meeting coming up to close it.
alter table public.chapters add column if not exists pick_days int not null default 7;
alter table public.chapters drop constraint if exists chapters_pick_days_check;
alter table public.chapters add constraint chapters_pick_days_check check (pick_days between 1 and 30);

create table if not exists public.pick_rounds (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.chapters on delete cascade,
  proposer_id uuid references public.people on delete set null,
  -- Everyone's chance at the draw, kept so members can see how it was done: [{person_id, name, chance}].
  odds jsonb,
  status text not null default 'proposing' check (status in ('proposing', 'voting', 'tied', 'closed', 'cancelled')),
  voting_ends timestamptz,
  -- The meeting voting closes at (6 hours after it starts), when there is one.
  closes_at_meeting int,
  winner_id uuid,
  meeting_number int,
  created_at timestamptz not null default now(),
  closed_at timestamptz
);
create index if not exists pick_rounds_chapter on public.pick_rounds (chapter_id, created_at desc);
-- One pick under way per club at a time.
create unique index if not exists pick_rounds_one_open on public.pick_rounds (chapter_id) where status in ('proposing', 'voting', 'tied');

create table if not exists public.pick_options (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.pick_rounds on delete cascade,
  position int not null check (position between 1 and 3),
  title text not null check (length(title) between 1 and 200),
  author text check (author is null or length(author) <= 120),
  cover_url text,
  note text check (note is null or length(note) <= 280),
  pages int check (pages is null or pages between 1 and 10000),
  hours numeric check (hours is null or (hours > 0 and hours <= 500)),
  proposal_id uuid references public.proposals on delete set null,
  unique (round_id, position)
);

create table if not exists public.pick_votes (
  round_id uuid not null references public.pick_rounds on delete cascade,
  person_id uuid not null references public.people on delete cascade,
  first_id uuid not null references public.pick_options on delete cascade,
  last_id uuid not null references public.pick_options on delete cascade,
  -- The voter's attendance weight when they voted.
  weight numeric not null check (weight >= 0 and weight <= 1),
  updated_at timestamptz not null default now(),
  primary key (round_id, person_id),
  check (first_id <> last_id)
);

alter table public.pick_rounds enable row level security;
alter table public.pick_options enable row level security;
alter table public.pick_votes enable row level security;
revoke all on public.pick_rounds, public.pick_options, public.pick_votes from anon, authenticated;
