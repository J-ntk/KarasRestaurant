-- Karas Restaurant database. Paste into Supabase > SQL Editor and run once, then run seed.sql.
-- Public visitors can read the menu, gallery, floor plan and settings, and can create a booking
-- only through create_booking(). Everything else needs an admin (a row in public.admins).

create extension if not exists pgcrypto;

-- Admins -----------------------------------------------------------------
create table if not exists admins (
  user_id uuid primary key references auth.users on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from admins where user_id = auth.uid())
$$;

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
language plpgsql security definer set search_path = public as $$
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
returns setof uuid language sql stable security definer set search_path = public as $$
  select table_id from booking_tables where date = p_date and seating = p_seating
$$;

-- The only way a visitor can write: one booking request, at most one table.
create or replace function create_booking(
  p_date date, p_seating text, p_guests int, p_name text, p_phone text,
  p_note text, p_table_id uuid, p_lang text
) returns text
language plpgsql security definer set search_path = public as $$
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

revoke all on function create_booking(date, text, int, text, text, text, uuid, text) from public;
grant execute on function create_booking(date, text, int, text, text, text, uuid, text) to anon, authenticated;
grant execute on function public_availability(date, text) to anon, authenticated;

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

-- Row level security -------------------------------------------------------
alter table admins enable row level security;
alter table settings enable row level security;
alter table areas enable row level security;
alter table dining_tables enable row level security;
alter table bookings enable row level security;
alter table booking_tables enable row level security;
alter table menu_categories enable row level security;
alter table menu_items enable row level security;
alter table media enable row level security;

drop policy if exists "own admin row" on admins;
create policy "own admin row" on admins for select using (user_id = auth.uid());

do $$
declare t text;
begin
  foreach t in array array['settings', 'areas', 'dining_tables', 'menu_categories', 'menu_items', 'media'] loop
    execute format('drop policy if exists "public read" on %I', t);
    execute format('drop policy if exists "admin write" on %I', t);
    execute format('create policy "admin write" on %I for all using (is_admin()) with check (is_admin())', t);
  end loop;
end $$;
create policy "public read" on settings for select using (true);
create policy "public read" on areas for select using (true);
create policy "public read" on dining_tables for select using (true);
create policy "public read" on menu_categories for select using (visible or is_admin());
create policy "public read" on menu_items for select using (visible or is_admin());
create policy "public read" on media for select using (visible or is_admin());

drop policy if exists "admin all" on bookings;
create policy "admin all" on bookings for all using (is_admin()) with check (is_admin());
drop policy if exists "admin read" on booking_tables;
create policy "admin read" on booking_tables for select using (is_admin());

-- Storage bucket for uploads from the admin page ---------------------------
insert into storage.buckets (id, name, public, file_size_limit)
values ('media', 'media', true, 52428800)
on conflict (id) do nothing;

drop policy if exists "media public read" on storage.objects;
create policy "media public read" on storage.objects for select using (bucket_id = 'media');
drop policy if exists "media admin insert" on storage.objects;
create policy "media admin insert" on storage.objects for insert with check (bucket_id = 'media' and is_admin());
drop policy if exists "media admin update" on storage.objects;
create policy "media admin update" on storage.objects for update using (bucket_id = 'media' and is_admin());
drop policy if exists "media admin delete" on storage.objects;
create policy "media admin delete" on storage.objects for delete using (bucket_id = 'media' and is_admin());

-- Live updates for the admin bookings list
do $$ begin
  alter publication supabase_realtime add table bookings;
exception when others then null; end $$;
