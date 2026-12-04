-- ============================================================================
-- 007_revenue_periods.sql
-- The revenue record becomes semester-based.
--
-- WHY
--   The archive used to publish one monthly series built from the private
--   transaction ledger. Every transaction carried the day it was typed in, so
--   the whole income of the study period landed in a single month and the
--   public chart showed one lump instead of a journey.
--
-- THE MODEL
--   * `revenue_periods` — one row per study period (Semester 1 … 8).
--     `amount` is the income recorded for that period. The running total is
--     the SUM of these rows, so the headline number can never drift away
--     from the semester data.
--   * `revenue_sources` — the COMPOSITION of that same money: how much came
--     from pure coding and how much from the other work. The sources are NOT
--     attributed to a period: there is no supporting information for that
--     split, so the table stays honest instead of inventing one. Their
--     amounts describe the same total, they do not add to it.
--
--   Future periods (Semester 6, 7, 8) are prepared with status 'upcoming'
--   and amount 0, so a period can exist before it has any income in it.
--   The public archive never publishes an upcoming period as a zero.
--
-- PRIVACY
--   Both tables hold aggregate figures only — no client names, references,
--   notes or payment records. The private `transactions` ledger stays
--   untouched and keeps its own admin-only access.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. revenue_periods — the semester journey
-- ---------------------------------------------------------------------------
create table if not exists public.revenue_periods (
  id            uuid primary key default gen_random_uuid(),
  semester      integer not null check (semester between 1 and 20),
  semester_end  integer not null default 1 check (semester_end >= semester),
  academic_year text not null,
  label         text not null,
  starts_on     date not null,
  ends_on       date not null,
  status        text not null default 'recorded'
                check (status in ('recorded', 'upcoming')),
  amount        bigint not null default 0 check (amount >= 0),
  sort_order    integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint revenue_periods_period_key unique (semester, semester_end),
  constraint revenue_periods_dates_check check (ends_on >= starts_on)
);

create index if not exists revenue_periods_order_idx
  on public.revenue_periods (sort_order, semester);

-- ---------------------------------------------------------------------------
-- 2. revenue_sources — the composition of the same money
-- ---------------------------------------------------------------------------
create table if not exists public.revenue_sources (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  category   text not null default 'other' check (category in ('coding', 'other')),
  amount     bigint not null default 0 check (amount >= 0),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint revenue_sources_name_key unique (name)
);

-- ---------------------------------------------------------------------------
-- 3. updated_at maintenance
-- ---------------------------------------------------------------------------
drop trigger if exists trg_revenue_periods_updated on public.revenue_periods;
create trigger trg_revenue_periods_updated before update on public.revenue_periods
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_revenue_sources_updated on public.revenue_sources;
create trigger trg_revenue_sources_updated before update on public.revenue_sources
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- 4. Public view — the aggregate the site reads
--    It honours the "show public revenue" switch in site_settings.
-- ---------------------------------------------------------------------------
create or replace view public.public_revenue_periods as
  select id, semester, semester_end, academic_year, label,
         starts_on, ends_on, status, amount, sort_order, updated_at
    from public.revenue_periods
   where coalesce(
           (select public_revenue from public.site_settings where id = true),
           true
         );

grant select on public.public_revenue_periods to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 5. Row level security
-- ---------------------------------------------------------------------------
alter table public.revenue_periods enable row level security;

drop policy if exists revenue_periods_read_public on public.revenue_periods;
create policy revenue_periods_read_public on public.revenue_periods
  for select using (
    coalesce((select public_revenue from public.site_settings where id = true), true)
  );

drop policy if exists revenue_periods_admin_all on public.revenue_periods;
create policy revenue_periods_admin_all on public.revenue_periods
  for all using (public.is_admin()) with check (public.is_admin());

alter table public.revenue_sources enable row level security;

drop policy if exists revenue_sources_read_admin on public.revenue_sources;
create policy revenue_sources_read_admin on public.revenue_sources
  for select using (public.is_admin());

drop policy if exists revenue_sources_admin_all on public.revenue_sources;
create policy revenue_sources_admin_all on public.revenue_sources
  for all using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- 6. Grants
-- ---------------------------------------------------------------------------
grant select, insert, update, delete on
  public.revenue_periods,
  public.revenue_sources
  to authenticated;

grant select on public.public_revenue_periods to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 7. public_metrics — the snapshot follows the semester model
--
--    The old columns described a monthly/transaction view. They are renamed
--    to what they now hold, and the running total is the sum of the periods.
-- ---------------------------------------------------------------------------
do $$
begin
  if exists (
       select 1 from information_schema.columns
        where table_schema = 'public' and table_name = 'public_metrics'
          and column_name = 'monthly_revenue')
     and not exists (
       select 1 from information_schema.columns
        where table_schema = 'public' and table_name = 'public_metrics'
          and column_name = 'current_period_revenue') then
    alter table public.public_metrics rename column monthly_revenue to current_period_revenue;
  end if;

  if exists (
       select 1 from information_schema.columns
        where table_schema = 'public' and table_name = 'public_metrics'
          and column_name = 'total_orders')
     and not exists (
       select 1 from information_schema.columns
        where table_schema = 'public' and table_name = 'public_metrics'
          and column_name = 'recorded_periods') then
    alter table public.public_metrics rename column total_orders to recorded_periods;
  end if;

  if exists (
       select 1 from information_schema.columns
        where table_schema = 'public' and table_name = 'public_metrics'
          and column_name = 'avg_order_value')
     and not exists (
       select 1 from information_schema.columns
        where table_schema = 'public' and table_name = 'public_metrics'
          and column_name = 'avg_period_revenue') then
    alter table public.public_metrics rename column avg_order_value to avg_period_revenue;
  end if;
end $$;

alter table public.public_metrics
  add column if not exists current_period_revenue bigint not null default 0;
alter table public.public_metrics
  add column if not exists recorded_periods integer not null default 0;
alter table public.public_metrics
  add column if not exists avg_period_revenue bigint not null default 0;

-- The monthly series described the old model. It is retired empty rather
-- than left holding a lump sum in a single month.
delete from public.public_revenue_monthly;

create or replace function public.refresh_public_metrics()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_total    bigint;
  v_current  bigint;
  v_periods  integer;
  v_avg      bigint;
  v_target   bigint;
  v_public   boolean;
begin
  select financial_target, public_revenue
    into v_target, v_public
    from public.site_settings
   where id = true;

  v_target := coalesce(v_target, 100000000);

  -- The running total is the sum of the recorded periods.
  select coalesce(sum(amount), 0)
    into v_total
    from public.revenue_periods
   where status = 'recorded';

  -- Semesters covered by the recorded periods (a row may span two of them).
  select coalesce(sum(semester_end - semester + 1), 0)
    into v_periods
    from public.revenue_periods
   where status = 'recorded';

  v_avg := case when v_periods > 0 then round(v_total / v_periods) else 0 end;

  -- The period the archive is in right now.
  select coalesce(sum(amount), 0)
    into v_current
    from public.revenue_periods
   where status = 'recorded'
     and current_date between starts_on and ends_on;

  -- Before the first period starts (or between two periods) the most recent
  -- recorded period is the current one.
  if v_current = 0 then
    select coalesce(max(amount), 0)
      into v_current
      from public.revenue_periods
     where status = 'recorded';
  end if;

  insert into public.public_metrics
    (id, total_revenue, current_period_revenue, recorded_periods,
     avg_period_revenue, target, updated_at)
  values
    (true, v_total, v_current, v_periods, v_avg, v_target, now())
  on conflict (id) do update set
    total_revenue         = excluded.total_revenue,
    current_period_revenue = excluded.current_period_revenue,
    recorded_periods      = excluded.recorded_periods,
    avg_period_revenue    = excluded.avg_period_revenue,
    target                = excluded.target,
    updated_at            = now();

  return;
end;
$$;

-- The periods drive the snapshot.
drop trigger if exists trg_revenue_periods_metrics on public.revenue_periods;
create trigger trg_revenue_periods_metrics
  after insert or update or delete on public.revenue_periods
  for each statement execute function public.trg_refresh_public_metrics();

-- ---------------------------------------------------------------------------
-- 8. Realtime — the public archive follows the period edits live
-- ---------------------------------------------------------------------------
do $$
begin
  alter publication supabase_realtime add table public.revenue_periods;
exception when duplicate_object then null;
end $$;

-- ---------------------------------------------------------------------------
-- 9. Seed — the real semester journey
--
--    Semester 1 started in September 2024, so the odd semesters run from
--    September and the even ones from March. Semester 1 and 2 are recorded
--    as one period because the two of them together are the figure the
--    owner keeps — splitting it would invent a number that was never given.
--
--    Semester 6, 7 and 8 are prepared as upcoming periods with no amount.
-- ---------------------------------------------------------------------------
insert into public.revenue_periods
  (semester, semester_end, academic_year, label, starts_on, ends_on, status, amount, sort_order)
values
  (1, 2, '2024/2025', 'Semester 1–2', '2024-09-01', '2025-08-31', 'recorded',   200000, 1),
  (3, 3, '2025/2026', 'Semester 3',   '2025-09-01', '2026-02-28', 'recorded',  2250000, 2),
  (4, 4, '2025/2026', 'Semester 4',   '2026-03-01', '2026-08-31', 'recorded',  6400000, 3),
  (5, 5, '2026/2027', 'Semester 5',   '2026-09-01', '2027-02-28', 'recorded', 61500000, 4),
  (6, 6, '2026/2027', 'Semester 6',   '2027-03-01', '2027-08-31', 'upcoming',        0, 5),
  (7, 7, '2027/2028', 'Semester 7',   '2027-09-01', '2028-02-29', 'upcoming',        0, 6),
  (8, 8, '2027/2028', 'Semester 8',   '2028-03-01', '2028-08-31', 'upcoming',        0, 7)
on conflict (semester, semester_end) do nothing;

-- The composition of the same total. These rows describe the money that is
-- already counted in the periods — they are not extra income.
insert into public.revenue_sources (name, category, amount, sort_order)
values
  ('Pure coding — website packages',        'coding', 35000000, 1),
  ('Pure coding — custom website development', 'coding', 17000000, 2),
  ('Internship, school work & other freelance', 'other', 18350000, 3)
on conflict (name) do nothing;

-- Initial snapshot.
select public.refresh_public_metrics();
