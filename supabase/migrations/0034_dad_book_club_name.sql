-- Jordan, 10 Dec: the Provo club is "Dad Book Club", not "Dad Book Club, Provo".
-- The club page already says Provo under the name. Only renames it if it still has the old name,
-- so a name the organizer has since chosen is left alone.
update public.chapters set name = 'Dad Book Club'
where slug = 'provo-dads' and name = 'Dad Book Club, Provo';
