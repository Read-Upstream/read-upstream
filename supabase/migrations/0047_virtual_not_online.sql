-- "Virtual", never "online", for clubs that meet by video call (Jordan, 12 Dec). The foundation's own club still
-- had "together online" in its description; change it only if nobody has rewritten it since.
update public.chapters
set about = 'Moms and dads anywhere, reading books worth talking about, together by video call.'
where slug = 'read-upstream-parents'
  and about = 'Moms and dads anywhere, reading books worth talking about, together online.';
