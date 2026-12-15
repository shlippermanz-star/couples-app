-- Couples app schema. Only people listed in `members` can read or write anything.
create table if not exists members (
  user_id uuid primary key references auth.users on delete cascade,
  display_name text not null
);
create or replace function is_member() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from members where user_id = auth.uid()) $$;

create table if not exists entries (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('date','memory')),
  title text not null,
  happened_on date not null default current_date,
  place text, lat double precision, lng double precision,
  notes text, rating int check (rating between 1 and 5), cost numeric,
  planned_by uuid references members(user_id),
  created_by uuid not null default auth.uid() references members(user_id),
  created_at timestamptz not null default now()
);
create table if not exists photos (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid references entries on delete set null,
  path text not null,
  taken_on date, lat double precision, lng double precision,
  created_by uuid not null default auth.uid() references members(user_id),
  created_at timestamptz not null default now()
);
create table if not exists bucket_items (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null default 'Travel',
  target text, notes text,
  done_on date, entry_id uuid references entries on delete set null,
  created_by uuid not null default auth.uid() references members(user_id),
  created_at timestamptz not null default now()
);
create table if not exists goals (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  current_value numeric not null default 0,
  target_value numeric not null default 1,
  unit text,
  created_by uuid not null default auth.uid() references members(user_id),
  created_at timestamptz not null default now()
);
create table if not exists settings (
  id int primary key default 1 check (id = 1),
  together_since date,
  app_title text default 'S · A'
);
insert into settings (id) values (1) on conflict do nothing;

alter table members enable row level security;
alter table entries enable row level security;
alter table photos enable row level security;
alter table bucket_items enable row level security;
alter table goals enable row level security;
alter table settings enable row level security;

create policy "members read members" on members for select using (is_member());
create policy "members all entries" on entries for all using (is_member()) with check (is_member());
create policy "members all photos" on photos for all using (is_member()) with check (is_member());
create policy "members all bucket" on bucket_items for all using (is_member()) with check (is_member());
create policy "members all goals" on goals for all using (is_member()) with check (is_member());
create policy "members all settings" on settings for all using (is_member()) with check (is_member());

-- Private photo bucket
insert into storage.buckets (id, name, public) values ('photos','photos', false) on conflict do nothing;
create policy "members read photos" on storage.objects for select using (bucket_id = 'photos' and is_member());
create policy "members add photos" on storage.objects for insert with check (bucket_id = 'photos' and is_member());
create policy "members delete photos" on storage.objects for delete using (bucket_id = 'photos' and is_member());

-- Tiny table the daily keep-alive ping reads, so the free project never pauses
create table if not exists heartbeat (id int primary key, at timestamptz default now());
insert into heartbeat (id) values (1) on conflict do nothing;
alter table heartbeat enable row level security;
create policy "anyone reads heartbeat" on heartbeat for select using (true);

-- Countdowns to things you're looking forward to, and little notes for each other
create table if not exists countdowns (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  on_date date not null,
  created_by uuid not null default auth.uid() references members(user_id),
  created_at timestamptz not null default now()
);
create table if not exists notes (
  id uuid primary key default gen_random_uuid(),
  body text not null,
  from_user uuid not null default auth.uid() references members(user_id),
  opened_at timestamptz,
  created_at timestamptz not null default now()
);
alter table countdowns enable row level security;
alter table notes enable row level security;
create policy "members all countdowns" on countdowns for all using (is_member()) with check (is_member());
create policy "members all notes" on notes for all using (is_member()) with check (is_member());

-- Only signed-in members may call is_member()
revoke execute on function public.is_member() from public, anon;
grant execute on function public.is_member() to authenticated;

-- Each person can change their own display name
create policy "members update own name" on members for update using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Live updates when the other person adds something
alter publication supabase_realtime add table entries, notes, bucket_items, photos;
