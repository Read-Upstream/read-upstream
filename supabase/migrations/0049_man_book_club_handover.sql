-- Handing Man Book Club (bentonville-readers) to Micah Roberts (Jordan, 12 Dec).
--
-- 1. Half ratings for members. Clubs that bring their history rated books in halves (4.5), and those ratings now
--    become a member's own (below), so a member's rating can be a half too. Whole numbers still fit.
alter table public.member_reviews alter column stars type numeric(2,1) using stars::numeric(2,1);
alter table public.member_reviews drop constraint if exists member_reviews_stars_check;
alter table public.member_reviews add constraint member_reviews_stars_check check (stars between 1 and 5 and stars * 2 = floor(stars * 2));

-- 2. A club's imported ratings can be held for whoever claims the club with its organizer link. On that claim they
--    become that person's own ratings, and the meeting's fixed club_rating is cleared, so the club's numbers come
--    from members from then on. Private: not added to the public column grant.
alter table public.chapters add column if not exists held_ratings boolean not null default false;

-- 3. A fresh one-time organizer link for Micah (only its SHA-256 is here; Jordan has the link). It replaces the club's
--    old organizer link.
update public.chapters
set organizer_key_hash = '9696dbb4cfe38cd54748228413fef7702dbcbf9c89020fad223f2fc32a92723b', held_ratings = true
where slug = 'bentonville-readers';
