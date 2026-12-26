-- Garden planner: bed measurements, plants placed in beds, and site settings.
-- Run this in Supabase after schema.sql and seed.sql: SQL Editor > New query > paste > Run.
-- It is safe to run more than once, and it keeps any beds and crops you already have.

alter table public.garden_beds
  add column if not exists length_m numeric check (length_m > 0 and length_m <= 50),
  add column if not exists width_m numeric check (width_m > 0 and width_m <= 6),
  add column if not exists x_m numeric not null default 0,
  add column if not exists y_m numeric not null default 0,
  add column if not exists rotated boolean not null default false;

-- One row per planted spot. A spot is a 30 cm square: col counts along the bed, row across it.
create table if not exists public.garden_plants (
  id uuid primary key default gen_random_uuid(),
  bed_id uuid not null references public.garden_beds(id) on delete cascade,
  crop text not null,                  -- a key from the plant catalogue (src/garden/plants.ts), or 'other'
  variety text,
  col int not null check (col >= 0),
  "row" int not null check ("row" >= 0),
  method text not null default 'plant' check (method in ('seed','plant')),
  planted_on date not null,
  packet_days int check (packet_days between 1 and 730),
  notes text,
  finished_on date,                    -- set when the spot is cleared; kept for crop rotation
  created_at timestamptz not null default now()
);
-- Only one living plant per spot.
create unique index if not exists garden_plants_spot on public.garden_plants (bed_id, col, "row") where finished_on is null;

create table if not exists public.garden_settings (
  id int primary key default 1 check (id = 1),
  zone text not null default '8a' check (zone in ('7a','7b','8a','8b','9a','9b','10a')),
  last_frost text not null default '05-08' check (last_frost ~ '^\d\d-\d\d$'),
  first_frost text not null default '10-20' check (first_frost ~ '^\d\d-\d\d$')
);

-- Catalogue plants the team has saved for later.
create table if not exists public.garden_picks (
  crop text primary key,               -- a key from the plant catalogue
  added_at timestamptz not null default now()
);

do $$
declare t text;
begin
  foreach t in array array['garden_plants','garden_settings','garden_picks'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "team can read" on public.%I', t);
    execute format('create policy "team can read" on public.%I for select to authenticated using (public.me() is not null)', t);
    execute format('drop policy if exists "garden team edits" on public.%I', t);
    execute format('create policy "garden team edits" on public.%I for all to authenticated using (public.in_area(''garden'')) with check (public.in_area(''garden''))', t);
  end loop;
end $$;

-- Supabase projects created since 2026 don't open new tables to signed-in users by default,
-- so grant access here. The row level security policies still decide who can read or change what.
grant select, insert, update, delete on all tables in schema public to authenticated;
