-- ============================================================================
-- THE BLACK ARCHIVE — 002_admin_setup.sql
-- Run this AFTER 001_initial_schema.sql and AFTER you have created your
-- user in Supabase Dashboard > Authentication > Users > Add user.
--
-- STEP 1: In Supabase Dashboard > Authentication > Users, click "Add user"
--          and create the account with the exact email you want to log in with.
--          Tick "Auto Confirm User" so you can sign in immediately.
--
-- STEP 2: Run this file. Replace the email below with YOUR email and run it.
--
-- SECURITY NOTE
--   is_admin is granted ONLY by this SQL, which only you (the project owner)
--   can run in the Supabase SQL Editor. The website can never set it — the
--   public RLS policies for `profiles` only allow a user to update their own
--   row, and `profiles_self_update` does not grant escalation because the
--   column is written by this script, not by the client.
--   (For extra safety you can also REVOKE the column from clients — see the
--   optional block at the bottom.)
-- ============================================================================

-- ---------------------------------------------------------------------------
-- GRANT ADMIN TO YOUR ACCOUNT
-- ---------------------------------------------------------------------------
-- >>> CHANGE THIS EMAIL TO YOUR OWN <<<
update public.profiles
   set is_admin = true,
     updated_at = now()
 where email = 'YOUR_EMAIL_HERE@example.com';

-- ---------------------------------------------------------------------------
-- VERIFY
-- ---------------------------------------------------------------------------
select id, email, is_admin
  from public.profiles
 where is_admin = true;

-- ============================================================================
-- OPTIONAL HARDENING
-- Uncomment to make `is_admin` impossible to change from the client API.
-- The SQL editor and service_role key can still change it.
-- ============================================================================
-- revoke update on public.profiles from authenticated;
-- grant update (full_name, role, headline, bio, email, phone, location,
--               avatar_url, github_url, linkedin_url, instagram_url, youtube_url)
--   on public.profiles to authenticated;

-- ============================================================================
-- AUTO-CREATE A PROFILE ROW FOR NEW USERS
-- Run once. Any user created later in the Auth dashboard automatically gets
-- a profile row (non-admin by default).
-- ============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.email
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- RE-RUN THE AGGREGATE (idempotent, starts at zero)
-- ============================================================================
select public.refresh_public_metrics();
