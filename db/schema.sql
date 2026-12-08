-- Karas Restaurant database (PostgreSQL, e.g. Neon from the Vercel dashboard).
-- Run once: Neon console > SQL Editor > paste this file, then db/seed.sql.
-- Only the site's server talks to the database: visitors book through create_booking(),
-- and everything else goes through the password-protected admin API.

create extension if not exists pgcrypto;

-- Settings (booking rules, live shows, reviews, contact) ------------------
create table if not exists settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

-- Floor plan --------------------------------------------------------------
create table if not exists areas (
  id uuid primary key default gen_random_uuid(),
  name jsonb not null,
  sort int not null default 0,
  width int not null default 1000,
  height int not null default 600,
  created_at timestamptz not null default now()
);

create table if not exists dining_tables (
  id uuid primary key default gen_random_uuid(),
  area_id uuid not null references areas on delete cascade,
  label text not null check (char_length(label) between 1 and 12),
  seats int not null check (seats between 1 and 80),
  shape text not null default 'rect' check (shape in ('rect', 'round')),
  x numeric not null default 0,
  y numeric not null default 0,
  w numeric not null default 90,
  h numeric not null default 80,
  rotation numeric not null default 0,
  active boolean not null default true,
  sort int not null default 0
);
create index if not exists dining_tables_area on dining_tables (area_id);

-- Bookings ----------------------------------------------------------------
create table if not exists bookings (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique default upper(substr(md5(gen_random_uuid()::text), 1, 6)),
  date date not null,
  seating text not null,
  guests int not null check (guests between 1 and 300),
  name text not null check (char_length(name) between 1 and 80),
  phone text check (char_length(phone) <= 30),
  note text check (char_length(note) <= 500),
  agency text check (char_length(agency) <= 80),
  lang text not null default 'en',
  source text not null default 'web' check (source in ('web', 'agency', 'admin', 'block')),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'cancelled')),
  table_ids uuid[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists bookings_date on bookings (date, seating);

-- One row per table a live booking holds. The unique key is what stops two
-- bookings getting the same table on the same evening and seating.
create table if not exists booking_tables (
  booking_id uuid not null references bookings on delete cascade,
  table_id uuid not null references dining_tables on delete cascade,
  date date not null,
  seating text not null,
  primary key (booking_id, table_id),
  unique (date, seating, table_id)
);

-- AFTER trigger: the booking row must exist before booking_tables can point at it.
create or replace function sync_booking_tables_after() returns trigger
language plpgsql as $$
begin
  delete from booking_tables where booking_id = new.id;
  if new.status in ('pending', 'accepted') and coalesce(array_length(new.table_ids, 1), 0) > 0 then
    insert into booking_tables (booking_id, table_id, date, seating)
    select new.id, t, new.date, new.seating from unnest(new.table_ids) as t;
  end if;
  return null;
end $$;
drop trigger if exists bookings_sync on bookings;
create trigger bookings_sync after insert or update of status, table_ids, date, seating on bookings
  for each row execute function sync_booking_tables_after();

create or replace function touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists bookings_touch on bookings;
create trigger bookings_touch before update on bookings for each row execute function touch_updated_at();

-- Which tables are taken for an evening + seating (no guest details).
create or replace function public_availability(p_date date, p_seating text)
returns setof uuid language sql stable as $$
  select table_id from booking_tables where date = p_date and seating = p_seating
$$;

-- The only way a visitor can write: one booking request, at most one table.
create or replace function create_booking(
  p_date date, p_seating text, p_guests int, p_name text, p_phone text,
  p_note text, p_table_id uuid, p_lang text
) returns text
language plpgsql as $$
declare
  cfg jsonb;
  today date := (now() at time zone 'Europe/Athens')::date;
  t_seats int;
  new_ref text;
begin
  select value into cfg from settings where key = 'booking';
  if cfg is not null and coalesce((cfg ->> 'enabled')::boolean, true) = false then raise exception 'closed'; end if;
  if p_date < today then raise exception 'date_in_past'; end if;
  if p_date > today + coalesce((cfg ->> 'max_days_ahead')::int, 120) then raise exception 'date_too_far'; end if;
  if cfg is not null and not ((cfg -> 'seatings') ? p_seating) then raise exception 'bad_seating'; end if;
  if p_guests < 1 or p_guests > 300 then raise exception 'bad_guests'; end if;
  if char_length(trim(coalesce(p_name, ''))) = 0 then raise exception 'name_required'; end if;
  if char_length(trim(coalesce(p_phone, ''))) < 6 then raise exception 'phone_required'; end if;
  if (select count(*) from bookings where date = p_date and source = 'web' and status = 'pending') >= 150 then
    raise exception 'too_many_requests';
  end if;
  if p_table_id is not null then
    select seats into t_seats from dining_tables where id = p_table_id and active;
    if t_seats is null then raise exception 'bad_table'; end if;
    if exists (select 1 from booking_tables where table_id = p_table_id and date = p_date and seating = p_seating) then
      raise exception 'table_taken';
    end if;
  end if;
  begin
    insert into bookings (date, seating, guests, name, phone, note, lang, source, table_ids)
    values (p_date, p_seating, p_guests, left(trim(p_name), 80), left(trim(p_phone), 30), nullif(left(trim(coalesce(p_note, '')), 500), ''),
            coalesce(nullif(p_lang, ''), 'en'), 'web', case when p_table_id is null then '{}' else array[p_table_id] end)
    returning ref into new_ref;
  exception when unique_violation then
    raise exception 'table_taken';
  end;
  return new_ref;
end $$;


-- Menu --------------------------------------------------------------------
create table if not exists menu_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name jsonb not null,
  note jsonb,
  sort int not null default 0,
  visible boolean not null default true
);

create table if not exists menu_items (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references menu_categories on delete cascade,
  name jsonb not null,
  description jsonb,
  allergens text[] not null default '{}',
  price numeric(8, 2),
  ask_price boolean not null default false,
  sort int not null default 0,
  visible boolean not null default true
);

-- Gallery: photos, videos and Instagram reels ------------------------------
create table if not exists media (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('photo', 'video', 'instagram')),
  url text not null,
  storage_path text,
  caption jsonb,
  sort int not null default 0,
  visible boolean not null default true,
  featured boolean not null default false,
  created_at timestamptz not null default now()
);

-- Guest reviews Fatih copies from Google (shown as postcards) ---------------
create table if not exists reviews (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  lang text not null default 'en',
  stars int not null default 5 check (stars between 1 and 5),
  text text not null check (char_length(text) between 1 and 600),
  date text check (char_length(date) <= 20),
  sort int not null default 0,
  visible boolean not null default true,
  created_at timestamptz not null default now()
);

-- Failed admin logins, to slow down password guessing ------------------------
create table if not exists login_failures (
  ip text not null,
  at timestamptz not null default now()
);
create index if not exists login_failures_ip on login_failures (ip, at);

-- Private values the public site never reads (for example the Google API key). Not reachable through /api/admin/db.
create table if not exists secrets (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

-- Round 5: a photo for each menu section card (optional).
alter table menu_categories add column if not exists photo text;
