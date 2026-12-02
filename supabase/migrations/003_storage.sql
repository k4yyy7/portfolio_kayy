-- ============================================================================
-- THE BLACK ARCHIVE — 003_storage.sql
-- Storage buckets + policies.
-- Run AFTER 001_initial_schema.sql.
--
-- BUCKETS
--   project-images   public read — project thumbnails
--   project-gallery  public read — project screenshots
--   music-files      public read — audio for the Coding Radio
--   profile-assets   PUBLIC READ is intentionally DISABLED (see below)
--
-- PRIVACY
--   Financial documents must never live in a public bucket. If you add
--   invoice scans later, create a PRIVATE bucket called `financial-docs`
--   and do NOT add a public read policy — see the bottom of this file.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Buckets
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('project-images',  'project-images',  true,  5242880,
   array['image/png','image/jpeg','image/webp','image/gif','image/avif']),
  ('project-gallery', 'project-gallery', true,  10485760,
   array['image/png','image/jpeg','image/webp','image/gif','image/avif']),
  ('music-files',     'music-files',     true,  26214400,
   array['audio/mpeg','audio/mp3','audio/wav','audio/x-wav','audio/ogg','audio/mp4','audio/aac']),
  ('profile-assets',  'profile-assets',  false, 5242880,
   array['image/png','image/jpeg','image/webp','image/avif'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- ---------------------------------------------------------------------------
-- Public read for the media buckets
-- ---------------------------------------------------------------------------
drop policy if exists "project-images public read" on storage.objects;
create policy "project-images public read" on storage.objects
  for select using (bucket_id = 'project-images');

drop policy if exists "project-gallery public read" on storage.objects;
create policy "project-gallery public read" on storage.objects
  for select using (bucket_id = 'project-gallery');

drop policy if exists "music-files public read" on storage.objects;
create policy "music-files public read" on storage.objects
  for select using (bucket_id = 'music-files');

-- ---------------------------------------------------------------------------
-- profile-assets: admins only (the bucket itself is private)
-- ---------------------------------------------------------------------------
drop policy if exists "profile-assets admin read" on storage.objects;
create policy "profile-assets admin read" on storage.objects
  for select using (bucket_id = 'profile-assets' and public.is_admin());

-- ---------------------------------------------------------------------------
-- Admin write access to every bucket
-- ---------------------------------------------------------------------------
drop policy if exists "admin upload project-images" on storage.objects;
create policy "admin upload project-images" on storage.objects
  for insert with check (bucket_id = 'project-images' and public.is_admin());

drop policy if exists "admin update project-images" on storage.objects;
create policy "admin update project-images" on storage.objects
  for update using (bucket_id = 'project-images' and public.is_admin());

drop policy if exists "admin delete project-images" on storage.objects;
create policy "admin delete project-images" on storage.objects
  for delete using (bucket_id = 'project-images' and public.is_admin());

drop policy if exists "admin upload project-gallery" on storage.objects;
create policy "admin upload project-gallery" on storage.objects
  for insert with check (bucket_id = 'project-gallery' and public.is_admin());

drop policy if exists "admin update project-gallery" on storage.objects;
create policy "admin update project-gallery" on storage.objects
  for update using (bucket_id = 'project-gallery' and public.is_admin());

drop policy if exists "admin delete project-gallery" on storage.objects;
create policy "admin delete project-gallery" on storage.objects
  for delete using (bucket_id = 'project-gallery' and public.is_admin());

drop policy if exists "admin upload music-files" on storage.objects;
create policy "admin upload music-files" on storage.objects
  for insert with check (bucket_id = 'music-files' and public.is_admin());

drop policy if exists "admin update music-files" on storage.objects;
create policy "admin update music-files" on storage.objects
  for update using (bucket_id = 'music-files' and public.is_admin());

drop policy if exists "admin delete music-files" on storage.objects;
create policy "admin delete music-files" on storage.objects
  for delete using (bucket_id = 'music-files' and public.is_admin());

drop policy if exists "admin manage profile-assets" on storage.objects;
create policy "admin manage profile-assets" on storage.objects
  for all using (bucket_id = 'profile-assets' and public.is_admin())
       with check (bucket_id = 'profile-assets' and public.is_admin());

-- ============================================================================
-- OPTIONAL: a fully private bucket for financial documents.
-- Create it, then UPLOAD through the admin panel's service-role path ONLY.
-- Never add a public read policy here.
-- ============================================================================
-- insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
-- values ('financial-docs', 'financial-docs', false, 10485760,
--         array['application/pdf','image/png','image/jpeg'])
-- on conflict (id) do nothing;
--
-- drop policy if exists "admin manage financial-docs" on storage.objects;
-- create policy "admin manage financial-docs" on storage.objects
--   for all using (bucket_id = 'financial-docs' and public.is_admin())
--        with check (bucket_id = 'financial-docs' and public.is_admin());
