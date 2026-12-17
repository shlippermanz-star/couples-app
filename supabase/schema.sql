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

-- ===== Phone notifications =====
-- push_subs: each phone that turned notifications on. push_config: keys, server-only (no policies).
-- push_config's one row (VAPID keys + hook secret) is inserted by hand, never committed.
create extension if not exists pg_net;
create extension if not exists pg_cron;
create table if not exists push_subs (
  endpoint text primary key,
  user_id uuid not null default auth.uid() references members(user_id) on delete cascade,
  p256dh text not null, auth text not null, created_at timestamptz not null default now()
);
alter table push_subs enable row level security;
create policy "own push subs" on push_subs for all using (user_id = auth.uid()) with check (user_id = auth.uid() and is_member());
create table if not exists push_config (
  id int primary key default 1 check (id = 1),
  vapid_public text not null, vapid_private text not null, subject text not null, hook_secret text not null
);
alter table push_config enable row level security;

-- send_push() calls the `notify` edge function (supabase/functions/notify)
create or replace function send_push(p_title text, p_body text, p_url text default '/', p_exclude uuid default null)
returns void language plpgsql security definer set search_path = public as $$
declare s text;
begin
  select hook_secret into s from push_config where id = 1;
  if s is null or not exists (select 1 from push_subs) then return; end if;
  perform net.http_post(
    url := 'https://lgqzolhisyzuoudjqpyk.supabase.co/functions/v1/notify',
    headers := jsonb_build_object('Content-Type','application/json','x-hook-secret', s),
    body := jsonb_build_object('title', p_title, 'body', p_body, 'url', p_url, 'exclude', p_exclude));
end $$;
revoke execute on function send_push(text,text,text,uuid) from public, anon, authenticated;

create or replace function push_on_change() returns trigger language plpgsql security definer set search_path = public as $$
declare who text;
begin
  if tg_table_name = 'notes' then
    select display_name into who from members where user_id = new.from_user;
    perform send_push('A sealed note', 'From ' || coalesce(who,'your love') || '. Open S · A to read it.', '/', new.from_user);
  elsif tg_table_name = 'entries' then
    select display_name into who from members where user_id = new.created_by;
    perform send_push(coalesce(who,'Someone') || ' added ' || case when new.kind = 'date' then 'a date' else 'a memory' end, new.title, '/journal', new.created_by);
  elsif tg_table_name = 'bucket_items' and new.done_on is not null and old.done_on is null then
    perform send_push('Ticked off the bucket list', new.title, '/plans', null);
  end if;
  return new;
end $$;
revoke execute on function push_on_change() from public, anon, authenticated;
create or replace trigger push_notes after insert on notes for each row execute function push_on_change();
create or replace trigger push_entries after insert on entries for each row execute function push_on_change();
create or replace trigger push_bucket after update on bucket_items for each row execute function push_on_change();

-- 9 AM Toronto: "this day" photos and close countdowns
create or replace function daily_push() returns void language plpgsql security definer set search_path = public as $$
declare today date := (now() at time zone 'America/Toronto')::date; n int; y int; c record;
begin
  select count(*), min(extract(year from taken_on))::int into n, y from photos
    where to_char(taken_on,'MM-DD') = to_char(today,'MM-DD') and taken_on < today;
  if n > 0 then
    perform send_push('This day, ' || y, n || ' photo' || case when n > 1 then 's' else '' end || ' from today in past years. Take a look.', '/journal?tab=photos', null);
  end if;
  for c in select title, on_date - today as d from countdowns where on_date - today in (0, 1, 7, 30) loop
    perform send_push(case when c.d = 0 then 'Today: ' || c.title when c.d = 1 then 'Tomorrow: ' || c.title else c.d || ' days to ' || c.title end, 'Counting down together.', '/', null);
  end loop;
end $$;
revoke execute on function daily_push() from public, anon, authenticated;
select cron.schedule('daily-push', '0 14 * * *', 'select public.daily_push()');

-- Date ideas page: both people's Love/OK/Skip grid, filters, hidden and custom ideas
alter table settings add column if not exists idea_prefs jsonb not null default '{}'::jsonb;
