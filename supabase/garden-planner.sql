-- Garden planner: bed measurements, plants placed in beds, and site settings.
-- Run this in Supabase after schema.sql and seed.sql: SQL Editor > New query > paste > Run.
-- It is safe to run more than once, and it keeps any beds and crops you already have.

alter table public.garden_beds
  add column if not exists length_m numeric check (length_m > 0 and length_m <= 50),
  add column if not exists width_m numeric check (width_m > 0 and width_m <= 50),
  add column if not exists x_m numeric not null default 0,
  add column if not exists y_m numeric not null default 0,
  add column if not exists rotated boolean not null default false,
  add column if not exists shape text not null default 'rect' check (shape in ('rect','round')),
  add column if not exists edging text not null default 'wood' check (edging in ('wood','stone','none'));

-- One row per planted spot. Positions count in steps of 30 cm: col along the bed, row across it.
create table if not exists public.garden_plants (
  id uuid primary key default gen_random_uuid(),
  bed_id uuid not null references public.garden_beds(id) on delete cascade,
  crop text not null,                  -- a key from the plant catalogue (src/garden/plants.ts), or 'other'
  variety text,
  col numeric(6,2) not null check (col >= 0),
  "row" numeric(6,2) not null check ("row" >= 0),
  method text not null default 'plant' check (method in ('seed','plant')),
  planted_on date not null,
  packet_days int check (packet_days between 1 and 730),
  notes text,
  finished_on date,                    -- set when the spot is cleared; kept for crop rotation
  created_at timestamptz not null default now()
);
-- Only one living plant per spot. Checked at the end of a change, so plants can swap places.
alter table public.garden_plants drop constraint if exists garden_plants_spot;
alter table public.garden_plants add constraint garden_plants_spot
  exclude using btree (bed_id with =, col with =, "row" with =) where (finished_on is null) deferrable initially deferred;

create table if not exists public.garden_settings (
  id int primary key default 1 check (id = 1),
  zone text not null default '8a' check (zone in ('7a','7b','8a','8b','9a','9b','10a')),
  last_frost text not null default '05-08' check (last_frost ~ '^\d\d-\d\d$'),
  first_frost text not null default '10-20' check (first_frost ~ '^\d\d-\d\d$'),
  plot_w numeric check (plot_w > 0 and plot_w <= 200),   -- the growing space on the plan, in metres
  plot_h numeric check (plot_h > 0 and plot_h <= 200)
);

alter table public.garden_settings
  add column if not exists north int not null default 0 check (north between 0 and 359),  -- compass bearing of the top of the plan
  add column if not exists lat numeric check (lat between -90 and 90),                    -- the garden's place, for live weather
  add column if not exists lon numeric check (lon between -180 and 180),
  add column if not exists rotation jsonb not null default '{}';                          -- changes made by hand to the rotation plan

-- What happened: jobs ticked off, harvests, watering and rain.
create table if not exists public.garden_log (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('done','harvest','water','rain')),
  on_date date not null,
  step text,                           -- the job it finishes (a step key from src/garden/care.ts)
  plant_ids uuid[] not null default '{}',  -- kept after a plant is deleted, so harvest totals stay right
  crop text, variety text,
  bed_id uuid references public.garden_beds(id) on delete set null,
  amount numeric check (amount > 0),
  unit text,
  note text,
  created_at timestamptz not null default now()
);
create index if not exists garden_log_date on public.garden_log (on_date);

-- Paths, trees and other things on the plan that aren't beds. Metres, from the top left corner.
create table if not exists public.garden_features (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('path','tree','hedge','building','water','compost')),
  name text,
  x_m numeric not null, y_m numeric not null,
  w_m numeric not null check (w_m > 0), h_m numeric not null check (h_m > 0),
  tall_m numeric not null default 0 check (tall_m between 0 and 50)
);
alter table public.garden_features add column if not exists crop text;  -- what a tree or hedge gives, a key from the plant catalogue

-- The seed box. The id is the crop and variety together.
create table if not exists public.garden_seeds (
  id text primary key,
  crop text not null,
  variety text,
  have boolean not null default true,
  amount text,
  use_by int check (use_by between 2000 and 2100)
);

-- Catalogue plants the team has saved for later.
create table if not exists public.garden_picks (
  crop text primary key,               -- a key from the plant catalogue
  added_at timestamptz not null default now()
);

-- Plants kept together under a name, such as Spring.
create table if not exists public.garden_sets (
  id text primary key,
  name text not null check (length(name) between 1 and 40),
  crops text[] not null default '{}',  -- keys from the plant catalogue
  sort int not null default 0
);

-- Places where wild plants and mushrooms were found. The whole team can see them.
create table if not exists public.garden_finds (
  id uuid primary key default gen_random_uuid(),
  what text not null default '',       -- a key from the wild guide, or empty for something else
  name text not null check (length(name) between 1 and 60),
  on_date date not null,
  note text not null default '',
  lat double precision not null check (lat between -90 and 90),
  lon double precision not null check (lon between -180 and 180)
);

-- The kitchen's menu, one row per dish.
create table if not exists public.garden_meals (
  id uuid primary key default gen_random_uuid(),
  on_date date not null,
  meal text not null check (meal in ('breakfast','lunch','dinner','drinks')),
  recipe text,                         -- a recipe id, or empty for something without one
  name text not null check (length(name) between 1 and 120),
  adults int not null default 0 check (adults between 0 and 1000),
  children int not null default 0 check (children between 0 and 1000)
);
create index if not exists garden_meals_date on public.garden_meals (on_date);

-- The team's own recipes, and its versions of the built-in ones (same id as in src/garden/menu/recipes.ts).
create table if not exists public.garden_recipes (
  id text primary key,
  data jsonb not null
);

do $$
declare t text;
begin
  foreach t in array array['garden_plants','garden_settings','garden_picks','garden_log','garden_features','garden_seeds','garden_sets','garden_finds'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "team can read" on public.%I', t);
    execute format('create policy "team can read" on public.%I for select to authenticated using (public.me() is not null)', t);
    execute format('drop policy if exists "garden team edits" on public.%I', t);
    execute format('create policy "garden team edits" on public.%I for all to authenticated using (public.in_area(''garden'')) with check (public.in_area(''garden''))', t);
  end loop;
  -- The kitchen writes its own menu. The garden team can too.
  foreach t in array array['garden_meals','garden_recipes'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "team can read" on public.%I', t);
    execute format('create policy "team can read" on public.%I for select to authenticated using (public.me() is not null)', t);
    execute format('drop policy if exists "kitchen team edits" on public.%I', t);
    execute format('create policy "kitchen team edits" on public.%I for all to authenticated using (public.in_area(''kitchen'') or public.in_area(''garden'')) with check (public.in_area(''kitchen'') or public.in_area(''garden''))', t);
  end loop;
end $$;

-- Supabase projects created since 2026 don't open new tables to signed-in users by default,
-- so grant access here. The row level security policies still decide who can read or change what.
grant select, insert, update, delete on all tables in schema public to authenticated;
