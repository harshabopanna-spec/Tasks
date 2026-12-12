-- Let signed-in users use the tables at all. Row Level Security (see
-- init_schema) still limits every row to its owner. The anon role gets
-- nothing: signed-out visitors can't touch tasks or projects.
grant select, insert, update, delete on table public.projects to authenticated;
grant select, insert, update, delete on table public.tasks to authenticated;
