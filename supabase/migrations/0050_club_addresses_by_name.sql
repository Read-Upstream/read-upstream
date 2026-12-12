-- Club web addresses say where the club meets and its name (Jordan, 12 Dec): /c/provo-dad-book-club, not /c/provo-dads.
-- Virtual clubs say "virtual": /c/virtual-21st-century-parenting-book-club. This replaces the town-plus-audience
-- addresses made when a club started (and the "virtual-<town>-<audience>" ones from #241).
--
-- Every old address is kept in club_address_history and redirects for good (src/proxy.ts), with its sub-path and query
-- string: invite, meeting, calendar, share and one-time organizer links already sent keep working.

create table if not exists public.club_address_history (
  old_slug text primary key check (old_slug ~ '^[a-z0-9-]{2,80}$'),
  chapter_id uuid not null references public.chapters(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists club_address_history_chapter on public.club_address_history (chapter_id);
alter table public.club_address_history enable row level security;
revoke all on public.club_address_history from anon, authenticated;

-- Moves a club to a new address in one step (Edit club). The old address goes in the history; a club taking back one
-- of its own old addresses takes it out. 'taken' when another club has it now or had it before.
create or replace function public.rename_club_address(club uuid, new_slug text) returns text
language plpgsql as $$
declare
  cur text;
begin
  select slug into cur from public.chapters where id = club for update;
  if cur is null then return 'taken'; end if;
  if cur = new_slug then return 'ok'; end if;
  if exists (select 1 from public.chapters where slug = new_slug)
     or exists (select 1 from public.club_address_history where old_slug = new_slug and chapter_id <> club) then
    return 'taken';
  end if;
  delete from public.club_address_history where old_slug = new_slug;
  insert into public.club_address_history (old_slug, chapter_id) values (cur, club)
    on conflict (old_slug) do update set chapter_id = excluded.chapter_id;
  update public.chapters set slug = new_slug where id = club;
  return 'ok';
end;
$$;
revoke all on function public.rename_club_address(uuid, text) from anon, authenticated, public;

-- The same words as addressWords() in src/lib/club-address.ts.
create or replace function pg_temp.address_words(s text) returns text language sql immutable as $$
  select trim(both '-' from regexp_replace(
    replace(replace(replace(lower(coalesce(s, '')), '&', ' and '), '''', ''), '’', ''),
    '[^a-z0-9]+', '-', 'g'))
$$;

-- The same rule as clubAddress(): place, then name, not repeating the place, cut at a whole word within 60.
create or replace function pg_temp.club_address(name text, town text, virtual boolean) returns text language plpgsql immutable as $$
declare
  place text := case when virtual then 'virtual' else pg_temp.address_words(split_part(coalesce(town, ''), ',', 1)) end;
  what text := coalesce(nullif(pg_temp.address_words(name), ''), 'book-club');
  full_ text;
begin
  if place = '' or what = place or what like place || '-%' then full_ := what; else full_ := place || '-' || what; end if;
  if length(full_) > 60 then
    full_ := left(full_, 60);
    if position('-' in full_) > 3 then full_ := regexp_replace(full_, '-[^-]*$', ''); end if;
  end if;
  return trim(both '-' from full_);
end;
$$;

do $$
declare
  c record;
  base text;
  cand text;
  n int;
begin
  -- The duplicate Provo page from 0015 (next.config.ts redirected it until now).
  insert into public.club_address_history (old_slug, chapter_id)
    select 'provo-dads-2', id from public.chapters where slug = 'provo-dads'
    on conflict do nothing;

  for c in select id, slug, name, town, virtual from public.chapters order by created_at loop
    -- The parents club's address is named in src/lib/site.ts (open to every account, the site's editors), so it is
    -- fixed whatever the club is called today.
    base := case when c.slug = 'read-upstream-parents' then 'virtual-21st-century-parenting-book-club'
                 else pg_temp.club_address(c.name, c.town, c.virtual) end;
    n := 1;
    loop
      cand := case when n = 1 then base else left(base, 60 - length(n::text) - 1) || '-' || n end;
      exit when cand = c.slug;
      exit when not exists (select 1 from public.chapters where slug = cand)
            and not exists (select 1 from public.club_address_history where old_slug = cand);
      n := n + 1;
    end loop;
    if cand <> c.slug then
      perform public.rename_club_address(c.id, cand);
    end if;
  end loop;
end;
$$;
