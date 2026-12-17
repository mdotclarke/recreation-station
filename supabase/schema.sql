-- Recreation Station HQ: database schema
-- Run this once in Supabase: SQL Editor > New query > paste > Run.
-- Then run seed.sql (after editing the emails at the top of it).

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------
-- People: everyone on the team. Adding a person here is the invite.
-- A person can only sign in if their email is in this table.
-- ---------------------------------------------------------------
create table public.people (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  email text not null unique,
  full_name text not null,
  role_title text,
  is_admin boolean not null default false,
  phone text,
  on_site_from date,
  on_site_to date,
  notes text,
  created_at timestamptz not null default now()
);

create table public.areas (
  id text primary key,                 -- e.g. 'garden'
  name text not null,
  lead_id uuid references public.people(id) on delete set null,
  summary text,
  responsibilities text[] not null default '{}',
  color text not null default '#4a6b4f',
  sort int not null default 0
);

create table public.area_members (
  area_id text references public.areas(id) on delete cascade,
  person_id uuid references public.people(id) on delete cascade,
  primary key (area_id, person_id)
);

create table public.phases (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  starts_on date not null,
  ends_on date not null,
  summary text,
  sort int not null default 0
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  details text,
  area_id text references public.areas(id) on delete set null,
  phase_id uuid references public.phases(id) on delete set null,
  owner_id uuid references public.people(id) on delete set null,
  start_date date,
  due_date date,
  status text not null default 'todo' check (status in ('todo','doing','blocked','done')),
  is_milestone boolean not null default false,
  created_by uuid references public.people(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.tasks (due_date);
create index on public.tasks (area_id);

create table public.task_comments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  author_id uuid references public.people(id) on delete set null,
  body text not null,
  created_at timestamptz not null default now()
);

-- Docs: SOPs, menus, guides, meeting notes. Plain text.
create table public.docs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  kind text not null default 'guide' check (kind in ('sop','menu','guide','notes')),
  area_id text references public.areas(id) on delete set null,
  body text not null default '',
  updated_by uuid references public.people(id) on delete set null,
  updated_at timestamptz not null default now()
);

-- Garden
create table public.garden_beds (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  location text,
  size text,
  notes text,
  sort int not null default 0
);

create table public.garden_plantings (
  id uuid primary key default gen_random_uuid(),
  bed_id uuid references public.garden_beds(id) on delete set null,
  crop text not null,
  variety text,
  sow_month int check (sow_month between 1 and 12),
  plant_out_month int check (plant_out_month between 1 and 12),
  harvest_from_month int check (harvest_from_month between 1 and 12),
  harvest_to_month int check (harvest_to_month between 1 and 12),
  for_kitchen boolean not null default true,
  status text not null default 'planned' check (status in ('planned','sown','growing','harvesting','finished')),
  notes text
);

-- Kitchen suppliers
create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text,
  contact_name text,
  phone text,
  email text,
  order_days text,
  lead_time text,
  is_local boolean not null default true,
  notes text
);

-- Onboarding checklist items (area_id null = everyone)
create table public.onboarding_items (
  id uuid primary key default gen_random_uuid(),
  area_id text references public.areas(id) on delete cascade,
  title text not null,
  sort int not null default 0
);

create table public.onboarding_done (
  person_id uuid references public.people(id) on delete cascade,
  item_id uuid references public.onboarding_items(id) on delete cascade,
  done_at timestamptz not null default now(),
  primary key (person_id, item_id)
);

-- ---------------------------------------------------------------
-- Helper functions
-- ---------------------------------------------------------------
create or replace function public.me() returns uuid
language sql stable security definer set search_path = public as $$
  select id from public.people where user_id = auth.uid()
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.people where user_id = auth.uid()), false)
$$;

create or replace function public.in_area(a text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin()
      or exists (select 1 from public.areas where id = a and lead_id = public.me())
      or exists (select 1 from public.area_members where area_id = a and person_id = public.me())
$$;

-- Only invited emails can create an account; link the account to the person.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.people where lower(email) = lower(new.email)) then
    raise exception 'This email has not been invited to Recreation Station';
  end if;
  return new;
end $$;

create or replace function public.link_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.people set user_id = new.id where lower(email) = lower(new.email);
  return new;
end $$;

create trigger on_auth_user_before_insert before insert on auth.users
  for each row execute function public.handle_new_user();
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.link_new_user();

-- Non-admins can't make themselves admin or change their own email.
-- (Only applies to requests from the app, not to the sign-up trigger above.)
create or replace function public.guard_people() returns trigger
language plpgsql set search_path = public as $$
begin
  if current_user = 'authenticated' and not public.is_admin() then
    new.is_admin := old.is_admin;
    new.email := old.email;
    new.user_id := old.user_id;
  end if;
  return new;
end $$;
create trigger guard_people before update on public.people
  for each row execute function public.guard_people();

create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at := now(); return new; end $$;
create trigger tasks_touch before update on public.tasks
  for each row execute function public.touch_updated_at();
create trigger docs_touch before update on public.docs
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------
-- Row level security: signed-in team members can read everything;
-- who can change what is set per table below.
-- ---------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['people','areas','area_members','phases','tasks','task_comments','docs',
    'garden_beds','garden_plantings','suppliers','onboarding_items','onboarding_done'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "team can read" on public.%I for select to authenticated using (public.me() is not null)', t);
  end loop;
end $$;

-- people
create policy "admins add people" on public.people for insert to authenticated with check (public.is_admin());
create policy "admins remove people" on public.people for delete to authenticated using (public.is_admin());
create policy "self or admin edit" on public.people for update to authenticated
  using (public.is_admin() or user_id = auth.uid());

-- areas and membership
create policy "admins add areas" on public.areas for insert to authenticated with check (public.is_admin());
create policy "admins remove areas" on public.areas for delete to authenticated using (public.is_admin());
create policy "lead or admin edit area" on public.areas for update to authenticated using (public.in_area(id) and (public.is_admin() or lead_id = public.me()));
create policy "lead or admin manage members" on public.area_members for all to authenticated
  using (public.is_admin() or exists (select 1 from public.areas where id = area_id and lead_id = public.me()))
  with check (public.is_admin() or exists (select 1 from public.areas where id = area_id and lead_id = public.me()));

-- phases
create policy "admins manage phases" on public.phases for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- tasks: anyone on the team can add one; owner, creator or area team can change it
create policy "team adds tasks" on public.tasks for insert to authenticated with check (public.me() is not null);
create policy "owner area or admin edit tasks" on public.tasks for update to authenticated
  using (public.is_admin() or owner_id = public.me() or created_by = public.me() or public.in_area(area_id));
create policy "creator area or admin delete tasks" on public.tasks for delete to authenticated
  using (public.is_admin() or created_by = public.me() or public.in_area(area_id));

-- comments
create policy "team comments" on public.task_comments for insert to authenticated with check (author_id = public.me());
create policy "author deletes comment" on public.task_comments for delete to authenticated using (author_id = public.me() or public.is_admin());

-- docs
create policy "team adds docs" on public.docs for insert to authenticated with check (public.me() is not null);
create policy "area or admin edit docs" on public.docs for update to authenticated
  using (public.is_admin() or updated_by = public.me() or public.in_area(area_id));
create policy "area or admin delete docs" on public.docs for delete to authenticated
  using (public.is_admin() or public.in_area(area_id));

-- garden: garden team
create policy "garden team beds" on public.garden_beds for all to authenticated
  using (public.in_area('garden')) with check (public.in_area('garden'));
create policy "garden team plantings" on public.garden_plantings for all to authenticated
  using (public.in_area('garden')) with check (public.in_area('garden'));

-- suppliers: kitchen team
create policy "kitchen team suppliers" on public.suppliers for all to authenticated
  using (public.in_area('kitchen')) with check (public.in_area('kitchen'));

-- onboarding
create policy "admins and leads manage onboarding items" on public.onboarding_items for all to authenticated
  using (public.is_admin() or (area_id is not null and public.in_area(area_id)))
  with check (public.is_admin() or (area_id is not null and public.in_area(area_id)));
create policy "tick own or as admin" on public.onboarding_done for all to authenticated
  using (person_id = public.me() or public.is_admin())
  with check (person_id = public.me() or public.is_admin());
