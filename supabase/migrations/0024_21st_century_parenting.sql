-- Jordan renamed the virtual club to 21st Century Parenting. The URL (/c/read-upstream-parents) stays the same.
update public.chapters set name = '21st Century Parenting Book Club'
where slug = 'read-upstream-parents';
