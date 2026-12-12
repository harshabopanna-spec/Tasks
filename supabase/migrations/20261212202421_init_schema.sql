-- Slice 1: projects and tasks, with Row Level Security.
-- See SPEC.md §2 for the data model.

-- ---------------------------------------------------------------------------
-- projects
-- ---------------------------------------------------------------------------
create table public.projects (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid()
                references auth.users (id) on delete cascade,
  name        text not null
                check (name = btrim(name) and name <> ''),
  context     text
                check (context in ('work', 'personal', 'home', 'health', 'travel')),
  archived    boolean not null default false,
  created_at  timestamptz not null default now(),

  -- Lets tasks reference (project id, owner) together, so a task can only
  -- point at a project owned by the same user.
  unique (id, user_id)
);

create index projects_user_id_idx on public.projects (user_id);

-- ---------------------------------------------------------------------------
-- tasks
-- ---------------------------------------------------------------------------
create table public.tasks (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid()
                  references auth.users (id) on delete cascade,
  title         text not null
                  check (title = btrim(title) and title <> ''),
  notes         text,
  status        text not null default 'open'
                  check (status in ('open', 'done')),
  context       text
                  check (context in ('work', 'personal', 'home', 'health', 'travel')),
  project_id    uuid,
  priority      smallint not null default 4
                  check (priority between 1 and 4),
  due_date      date,          -- a calendar date in IST
  due_time      time,          -- IST wall-clock time; only with due_date
  remind_at     timestamptz,   -- absolute instant, stored in UTC
  reminded_at   timestamptz,   -- set when the push is sent (slice 4)
  recurrence    text,          -- RFC 5545 RRULE (slice 5)
  completed_at  timestamptz,
  source        text not null default 'web'
                  check (source in ('web', 'duet')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),

  constraint tasks_due_time_needs_due_date
    check (due_time is null or due_date is not null),
  constraint tasks_completed_at_matches_status
    check ((status = 'done') = (completed_at is not null)),

  -- Deleting a project keeps its tasks and just clears project_id.
  constraint tasks_project_fk
    foreign key (project_id, user_id)
    references public.projects (id, user_id)
    on delete set null (project_id)
);

create index tasks_user_status_due_idx
  on public.tasks (user_id, status, due_date);
create index tasks_pending_reminders_idx
  on public.tasks (remind_at)
  where reminded_at is null and status = 'open';
create index tasks_project_id_idx on public.tasks (project_id);

-- Keep updated_at current on every update.
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger tasks_set_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security: each row is visible and writable only by its owner.
-- ---------------------------------------------------------------------------
alter table public.projects enable row level security;
alter table public.tasks enable row level security;

create policy "Owners can read their projects"
  on public.projects for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Owners can create their projects"
  on public.projects for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Owners can update their projects"
  on public.projects for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "Owners can delete their projects"
  on public.projects for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "Owners can read their tasks"
  on public.tasks for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Owners can create their tasks"
  on public.tasks for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Owners can update their tasks"
  on public.tasks for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "Owners can delete their tasks"
  on public.tasks for delete to authenticated
  using ((select auth.uid()) = user_id);
