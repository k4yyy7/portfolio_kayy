-- ============================================================================
-- THE BLACK ARCHIVE — 001_initial_schema.sql
-- Supabase / PostgreSQL schema.
--
-- HOW TO RUN:
--   1. Open your Supabase project dashboard > SQL Editor > New query
--   2. Paste this entire file and press Run.
--   3. Then run 002_admin_setup.sql to create your first admin account.
--
-- DESIGN NOTES
--   * `transactions` holds PRIVATE records (client names, notes, references).
--     It has NO public SELECT policy — only authenticated admins can read it.
--   * `public_metrics`, `public_revenue_monthly` and `public_milestones` are
--     AGGREGATE tables maintained by a SECURITY DEFINER trigger. The public
--     site reads only these. Client identity never leaves the admin panel.
--   * Every table has RLS enabled.
--   * Amounts are stored as INTEGER Rupiah (no cents, no floats).
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 0. Extensions
-- ---------------------------------------------------------------------------
create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- 1. Enums
-- ---------------------------------------------------------------------------
do $$ begin
  create type public.transaction_type as enum (
    'full_payment', 'down_payment', 'remaining_payment', 'refund', 'adjustment'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.payment_status as enum (
    'pending', 'completed', 'cancelled', 'refunded'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.project_visibility as enum ('public', 'private');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- 2. profiles — one row per authenticated user
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  full_name    text,
  role         text default 'Full-Stack Developer',
  headline     text,
  bio          text,
  email        text,
  phone        text,
  location     text,
  avatar_url   text,
  github_url   text,
  linkedin_url text,
  instagram_url text,
  youtube_url  text,
  is_admin     boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

comment on column public.profiles.is_admin is
  'Admins may manage all content and private financial records. Verified by RLS.';

-- ---------------------------------------------------------------------------
-- 3. projects
-- ---------------------------------------------------------------------------
create table if not exists public.projects (
  id            uuid primary key default gen_random_uuid(),
  title         text not null,
  slug          text not null unique,
  category      text not null default 'personal'
                check (category in ('academic','personal','client','business','experiment')),
  description   text,
  problem       text,
  solution      text,
  contribution  text,
  technologies  text[] not null default '{}',
  thumbnail_url text,
  gallery       text[] not null default '{}',
  github_url    text,
  demo_url      text,
  status        text,
  year          text,
  featured      boolean not null default false,
  visibility    public.project_visibility not null default 'public',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists projects_visibility_idx on public.projects (visibility);
create index if not exists projects_category_idx   on public.projects (category);
create index if not exists projects_featured_idx   on public.projects (featured);

-- ---------------------------------------------------------------------------
-- 4. transactions — PRIVATE financial records
-- ---------------------------------------------------------------------------
create table if not exists public.transactions (
  id               uuid primary key default gen_random_uuid(),
  reference        text not null unique,           -- internal reference / order id
  client_name      text,                           -- NEVER exposed publicly
  client_phone     text,                           -- NEVER exposed publicly
  client_email     text,                           -- NEVER exposed publicly
  amount           integer not null check (amount >= 0),   -- Rupiah, integer
  transaction_type public.transaction_type not null default 'full_payment',
  payment_status   public.payment_status not null default 'pending',
  transaction_date date not null default current_date,
  notes            text,                           -- NEVER exposed publicly
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists transactions_status_idx on public.transactions (payment_status);
create index if not exists transactions_date_idx   on public.transactions (transaction_date);
create index if not exists transactions_type_idx   on public.transactions (transaction_type);

-- ---------------------------------------------------------------------------
-- 5. public_metrics — single-row aggregate snapshot for the public site
-- ---------------------------------------------------------------------------
create table if not exists public.public_metrics (
  id               boolean primary key default true check (id),
  total_revenue    bigint not null default 0,
  monthly_revenue  bigint not null default 0,
  total_orders     integer not null default 0,
  avg_order_value  bigint not null default 0,
  target           bigint not null default 100000000,
  updated_at       timestamptz not null default now()
);

insert into public.public_metrics (id) values (true) on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- 6. public_revenue_monthly — per-month aggregate (no client data)
-- ---------------------------------------------------------------------------
create table if not exists public.public_revenue_monthly (
  month    date primary key,       -- always the first day of the month
  revenue bigint not null default 0,
  orders  integer not null default 0
);

-- ---------------------------------------------------------------------------
-- 7. public_milestones — achievement timeline (aggregate / public safe)
-- ---------------------------------------------------------------------------
create table if not exists public.public_milestones (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  description text,
  amount      bigint,
  achieved_at timestamptz not null default now(),
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 8. playlists + tracks
-- ---------------------------------------------------------------------------
create table if not exists public.playlists (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  slug       text not null unique,
  position   integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.tracks (
  id          uuid primary key default gen_random_uuid(),
  playlist_id uuid not null references public.playlists(id) on delete cascade,
  title       text not null,
  artist      text,
  album       text,
  audio_url   text not null,
  artwork_url text,
  duration    numeric,
  position    integer not null default 0,
  created_at  timestamptz not null default now()
);

create index if not exists tracks_playlist_idx on public.tracks (playlist_id);

-- ---------------------------------------------------------------------------
-- 9. builder_logs
-- ---------------------------------------------------------------------------
create table if not exists public.builder_logs (
  id         uuid primary key default gen_random_uuid(),
  title      text not null,
  excerpt    text,
  content    text,
  category   text not null default 'Update',
  tags       text[] not null default '{}',
  image_url  text,
  published  boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists builder_logs_published_idx on public.builder_logs (published, created_at desc);

-- ---------------------------------------------------------------------------
-- 10. skills
-- ---------------------------------------------------------------------------
create table if not exists public.skills (
  id         uuid primary key default gen_random_uuid(),
  category   text not null,
  name       text not null,
  icon       text,
  position   integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists skills_category_idx on public.skills (category);

-- ---------------------------------------------------------------------------
-- 11. experience
-- ---------------------------------------------------------------------------
create table if not exists public.experience (
  id           uuid primary key default gen_random_uuid(),
  role         text not null,
  organization text,
  location     text,
  period       text,
  kind         text,
  highlights   text[] not null default '{}',
  technologies text[] not null default '{}',
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 12. site_settings — single-row key/value for the public site
-- ---------------------------------------------------------------------------
create table if not exists public.site_settings (
  id               boolean primary key default true check (id),
  public_revenue   boolean not null default true,
  financial_target bigint not null default 100000000,
  availability     text,
  hero_title       text,
  hero_subtitle    text,
  music_enabled    boolean not null default true,
  updated_at       timestamptz not null default now()
);

insert into public.site_settings (id) values (true) on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- 13. updated_at maintenance
-- ---------------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated    on public.profiles;
create trigger trg_profiles_updated    before update on public.profiles
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_projects_updated    on public.projects;
create trigger trg_projects_updated    before update on public.projects
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_transactions_updated on public.transactions;
create trigger trg_transactions_updated before update on public.transactions
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_builder_logs_updated on public.builder_logs;
create trigger trg_builder_logs_updated before update on public.builder_logs
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_site_settings_updated on public.site_settings;
create trigger trg_site_settings_updated before update on public.site_settings
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- 14. Admin role helper
-- ---------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select p.is_admin from public.profiles p where p.id = auth.uid()),
    false
  );
$$;

-- ============================================================================
-- 15. AGGREGATION — the public/private boundary
--
-- This trigger recomputes the PUBLIC aggregate tables from `transactions`.
-- It is SECURITY DEFINER so it can write to tables whose policies restrict
-- writes to admins. It reads transactions but only ever writes NUMBERS —
-- no client identity is copied anywhere public.
--
-- Revenue rule: only rows with payment_status = 'completed' count.
--   * 'refunded' rows are excluded (already reversed).
--   * 'pending' and 'cancelled' rows are excluded.
--   * A 'refund' transaction_type is treated as a NEGATIVE adjustment
--     (reduces revenue) and still requires payment_status = 'completed'.
--   * 'adjustment' rows are added as-is (signed via the amount field).
-- ============================================================================
-- A plain function, not a trigger function: it is also called directly by the
-- settings trigger and by the initial snapshot below.
create or replace function public.refresh_public_metrics()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_total bigint;
  v_orders integer;
  v_aov bigint;
  v_month bigint;
  v_target bigint;
  v_public boolean;
begin
  -- Target & public visibility come from site_settings
  select financial_target, public_revenue
    into v_target, v_public
    from public.site_settings
   where id = true;

  v_target := coalesce(v_target, 100000000);

  -- Totals: completed transactions only.
  -- Refunds (type = 'refund') reduce the total; adjustments use their signed amount.
  select
    coalesce(sum(
      case
        when transaction_type = 'refund' then -amount
        else amount
      end
    ), 0),
    count(*)
  into v_total, v_orders
  from public.transactions
  where payment_status = 'completed';

  v_aov := case when v_orders > 0 then round(v_total / v_orders) else 0 end;

  -- Current month revenue
  select coalesce(sum(
           case when transaction_type = 'refund' then -amount else amount end
         ), 0)
    into v_month
  from public.transactions
  where payment_status = 'completed'
    and transaction_date >= date_trunc('month', current_date)
    and transaction_date <  date_trunc('month', current_date) + interval '1 month';

  -- Upsert the snapshot
  insert into public.public_metrics
    (id, total_revenue, monthly_revenue, total_orders, avg_order_value, target, updated_at)
  values
    (true, v_total, v_month, v_orders, v_aov, v_target, now())
  on conflict (id) do update set
    total_revenue   = excluded.total_revenue,
    monthly_revenue = excluded.monthly_revenue,
    total_orders    = excluded.total_orders,
    avg_order_value = excluded.avg_order_value,
    target          = excluded.target,
    updated_at      = now();

  -- Rebuild the monthly series (aggregate only)
  delete from public.public_revenue_monthly;

  insert into public.public_revenue_monthly (month, revenue, orders)
  select
    date_trunc('month', transaction_date)::date,
    coalesce(sum(case when transaction_type = 'refund' then -amount else amount end), 0),
    count(*)
  from public.transactions
  where payment_status = 'completed'
  group by 1
  order by 1;

  return;
end;
$$;

-- Trigger wrapper: the trigger itself must call a function that RETURNS TRIGGER.
create or replace function public.trg_refresh_public_metrics()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.refresh_public_metrics();
  return null;
end;
$$;

drop trigger if exists trg_transactions_metrics on public.transactions;
create trigger trg_transactions_metrics
  after insert or update or delete on public.transactions
  for each statement execute function public.trg_refresh_public_metrics();

-- Keep the aggregate target in sync when site_settings changes.
create or replace function public.refresh_metrics_on_settings()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.refresh_public_metrics();
  return null;
end;
$$;

drop trigger if exists trg_site_settings_metrics on public.site_settings;
create trigger trg_site_settings_metrics
  after insert or update on public.site_settings
  for each row execute function public.refresh_metrics_on_settings();

-- ============================================================================
-- 16. ROW LEVEL SECURITY
-- ============================================================================

-- profiles -------------------------------------------------------------------
alter table public.profiles enable row level security;

-- Authenticated users may read their own row, and admins may read all rows.
-- There is deliberately NO policy that lets an anonymous visitor read the
-- table directly — the public site reads the `public_profile` view below.
drop policy if exists profiles_read_public on public.profiles;
drop policy if exists profiles_read_authenticated on public.profiles;
create policy profiles_read_authenticated on public.profiles
  for select using (auth.uid() = id or public.is_admin());

drop policy if exists profiles_self_update on public.profiles;
create policy profiles_self_update on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists profiles_admin_all on public.profiles;
create policy profiles_admin_all on public.profiles
  for all using (public.is_admin()) with check (public.is_admin());

-- A public-safe view: only the owner's own (admin) profile row is exposed,
-- and only the columns that are already public on the site.
create or replace view public.public_profile as
  select full_name, role, headline, bio, email, phone, location,
         avatar_url, github_url, linkedin_url, instagram_url, youtube_url,
         updated_at
    from public.profiles
   where is_admin = true
   order by created_at asc
   limit 1;

grant select on public.public_profile to anon, authenticated;

-- projects -------------------------------------------------------------------
alter table public.projects enable row level security;

drop policy if exists projects_read_public on public.projects;
create policy projects_read_public on public.projects
  for select using (visibility = 'public');

drop policy if exists projects_admin_all on public.projects;
create policy projects_admin_all on public.projects
  for all using (public.is_admin()) with check (public.is_admin());

-- transactions ---------------------------------------------------------------
-- NOTE: there is intentionally NO public SELECT policy here.
alter table public.transactions enable row level security;

drop policy if exists transactions_admin_all on public.transactions;
create policy transactions_admin_all on public.transactions
  for all using (public.is_admin()) with check (public.is_admin());

-- public_metrics -------------------------------------------------------------
alter table public.public_metrics enable row level security;

drop policy if exists public_metrics_read on public.public_metrics;
create policy public_metrics_read on public.public_metrics
  for select using (
    coalesce((select public_revenue from public.site_settings where id = true), true)
  );

drop policy if exists public_metrics_admin on public.public_metrics;
create policy public_metrics_admin on public.public_metrics
  for all using (public.is_admin()) with check (public.is_admin());

-- public_revenue_monthly -----------------------------------------------------
alter table public.public_revenue_monthly enable row level security;

drop policy if exists public_monthly_read on public.public_revenue_monthly;
create policy public_monthly_read on public.public_revenue_monthly
  for select using (
    coalesce((select public_revenue from public.site_settings where id = true), true)
  );

drop policy if exists public_monthly_admin on public.public_revenue_monthly;
create policy public_monthly_admin on public.public_revenue_monthly
  for all using (public.is_admin()) with check (public.is_admin());

-- public_milestones ----------------------------------------------------------
alter table public.public_milestones enable row level security;

drop policy if exists public_milestones_read on public.public_milestones;
create policy public_milestones_read on public.public_milestones
  for select using (
    coalesce((select public_revenue from public.site_settings where id = true), true)
  );

drop policy if exists public_milestones_admin on public.public_milestones;
create policy public_milestones_admin on public.public_milestones
  for all using (public.is_admin()) with check (public.is_admin());

-- playlists / tracks ---------------------------------------------------------
alter table public.playlists enable row level security;
alter table public.tracks enable row level security;

drop policy if exists playlists_read_public on public.playlists;
create policy playlists_read_public on public.playlists for select using (true);

drop policy if exists playlists_admin_all on public.playlists;
create policy playlists_admin_all on public.playlists
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists tracks_read_public on public.tracks;
create policy tracks_read_public on public.tracks for select using (true);

drop policy if exists tracks_admin_all on public.tracks;
create policy tracks_admin_all on public.tracks
  for all using (public.is_admin()) with check (public.is_admin());

-- builder_logs ---------------------------------------------------------------
alter table public.builder_logs enable row level security;

drop policy if exists builder_logs_read_public on public.builder_logs;
create policy builder_logs_read_public on public.builder_logs
  for select using (published = true);

drop policy if exists builder_logs_admin_all on public.builder_logs;
create policy builder_logs_admin_all on public.builder_logs
  for all using (public.is_admin()) with check (public.is_admin());

-- skills ---------------------------------------------------------------------
alter table public.skills enable row level security;

drop policy if exists skills_read_public on public.skills;
create policy skills_read_public on public.skills for select using (true);

drop policy if exists skills_admin_all on public.skills;
create policy skills_admin_all on public.skills
  for all using (public.is_admin()) with check (public.is_admin());

-- experience -----------------------------------------------------------------
alter table public.experience enable row level security;

drop policy if exists experience_read_public on public.experience;
create policy experience_read_public on public.experience for select using (true);

drop policy if exists experience_admin_all on public.experience;
create policy experience_admin_all on public.experience
  for all using (public.is_admin()) with check (public.is_admin());

-- site_settings --------------------------------------------------------------
alter table public.site_settings enable row level security;

drop policy if exists site_settings_read_public on public.site_settings;
create policy site_settings_read_public on public.site_settings for select using (true);

drop policy if exists site_settings_admin_all on public.site_settings;
create policy site_settings_admin_all on public.site_settings
  for all using (public.is_admin()) with check (public.is_admin());

-- ============================================================================
-- 17. REALTIME — publish the public aggregate + content tables
-- ============================================================================
do $$
begin
  alter publication supabase_realtime add table public.public_metrics;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.public_revenue_monthly;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.projects;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.builder_logs;
exception when duplicate_object then null;
end $$;

-- ============================================================================
-- 18. TABLE PRIVILEGES
--     Tables created from the SQL editor do not inherit Supabase's default
--     privileges, so the roles are granted explicitly here. RLS still applies:
--     a grant only opens the door, the policy decides who gets through.
-- ============================================================================

-- Anonymous visitors: read the public-safe tables only. No write access.
grant select on
  public.projects,
  public.skills,
  public.experience,
  public.site_settings,
  public.playlists,
  public.tracks,
  public.builder_logs,
  public.public_metrics,
  public.public_revenue_monthly,
  public.public_milestones,
  public.public_profile
  to anon;

-- Signed-in admins: manage content. The RLS policies check public.is_admin().
grant select, insert, update, delete on
  public.projects,
  public.skills,
  public.experience,
  public.site_settings,
  public.playlists,
  public.tracks,
  public.builder_logs,
  public.transactions
  to authenticated;

grant select on
  public.profiles,
  public.public_metrics,
  public.public_revenue_monthly,
  public.public_milestones
  to authenticated;

grant usage, select on all sequences in schema public to anon, authenticated;
grant all on all tables in schema public to service_role;

-- ============================================================================
-- 19. Seed the default playlists (matching the site's Coding Radio lists)
-- ============================================================================
insert into public.playlists (name, slug, position) values
  ('Deep Work', 'deep-work', 0),
  ('Late Night Coding', 'late-night-coding', 1),
  ('Coding Focus', 'coding-focus', 2),
  ('Ambient Productivity', 'ambient-productivity', 3),
  ('Motivation Mode', 'motivation-mode', 4)
on conflict (slug) do nothing;

-- Initial aggregate snapshot (zero — never fabricate revenue)
select public.refresh_public_metrics();
