-- Jordan, 11 Dec: members' reviews and star ratings are published on the site by default, with the
-- reviewer's first name. New reviews only: existing reviews keep whatever they are set to now.
alter table public.member_reviews alter column shown set default 'name';
