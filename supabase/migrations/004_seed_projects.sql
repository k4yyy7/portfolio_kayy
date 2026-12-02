-- ============================================================================
-- THE BLACK ARCHIVE — 004_seed_projects.sql
-- Seeds the Project Vault with the REAL projects from the existing
-- portfolio (same titles, descriptions, links, and thumbnail files).
--
-- Run AFTER 001_initial_schema.sql. Safe to re-run: it upserts by slug.
--
-- NOTE: thumbnails point at the repo-relative image files. If you later move
-- images into Supabase Storage, update `thumbnail_url` to the public URL.
-- ============================================================================

insert into public.projects
  (title, slug, category, description, problem, solution, contribution,
   technologies, thumbnail_url, github_url, demo_url, status, year, featured, visibility)
values
(
  'Daily Safety Report System',
  'daily-safety-report-system',
  'client',
  'Fleet safety reporting web app — Admin CRUD, daily and monthly charts, and Excel export for PT Sakura Java Indonesia.',
  'Safety reporting was still manual, so the safety department had no fast way to consolidate daily fleet activity into a report.',
  'A reporting web app with an admin CRUD layer, daily and monthly data visualisation, and one-click Excel export that replaced the manual paperwork flow.',
  'Built the admin CRUD system, the Chart.js daily and monthly visualisations, the Excel export workflow, and the delivery-note (Surat Jalan) module.',
  array['Laravel','MySQL','Chart.js','PHPExcel','Tailwind'],
  'sakuraproject.png',
  'https://github.com/k4yyy7/PPIC_DELIVERY.git',
  '',
  'Live',
  '2025',
  true,
  'public'
),
(
  'Drive Your Dream',
  'drive-your-dream',
  'academic',
  'Car rental platform with 10+ enhanced CRUD features — booking system, user management, and refined UX.',
  'A campus project needed a car rental flow that went beyond a plain CRUD table and felt usable for real renters.',
  'A full booking platform with vehicle availability, booking lifecycle, and user management, extended with 10 additional features over the base CRUD.',
  'Implemented the booking flow, the user management module, and the additional feature set that extended the standard CRUD scope.',
  array['PHP','Laravel','MySQL','Bootstrap'],
  'driveyourdream.png',
  'https://github.com/k4yyy7/web-DYD.git',
  'https://youtu.be/fuDL4ZOcFzQ',
  'Academic',
  '2024',
  true,
  'public'
),
(
  'Complaint System',
  'complaint-system',
  'academic',
  'Public complaint platform — users submit issues, admins provide structured feedback and response tracking.',
  'Public complaints arrived without structure and there was no way to track whether an admin had responded.',
  'A complaint intake site where the public submits an issue and admins reply with structured feedback, keeping response status visible end to end.',
  'Built the complaint submission flow, the admin response and feedback panel, and the response-tracking status logic.',
  array['PHP','Laravel','MySQL'],
  'pengaduanweb.png',
  'https://github.com/k4yyy7/web-complaint',
  '',
  'Academic',
  '2025',
  false,
  'public'
),
(
  'Karate Dojo Promotional Site',
  'karate-dojo-promotional-site',
  'client',
  'Promotional website with member profiles, training schedules, photo galleries, and online registration.',
  'A dojo needed a public presence that could promote classes and let new members register online.',
  'A promotional site with member profiles, a training schedule, photo galleries, and an online member registration flow.',
  'Delivered the full front end, the schedule and gallery sections, and the online registration form handling.',
  array['HTML/CSS','JavaScript','PHP'],
  'dojo.png',
  'https://github.com/k4yyy7/dojo-gracik.git',
  '',
  'Client',
  '2025',
  false,
  'public'
),
(
  'Ticketing App',
  'ticketing-app',
  'academic',
  'Online ticket booking for events and transportation — built natively with Flutter and Dart.',
  'Event and transport tickets were being sold by hand, with no shared availability view.',
  'A native mobile app where tickets for events and transportation can be browsed and booked on device.',
  'Built the Flutter/Dart application, including the ticket browsing and booking screens.',
  array['Flutter','Dart','Firebase'],
  'tiketing.png',
  '',
  'https://youtu.be/K7aTKvTpXiE',
  'Mobile',
  '2025',
  false,
  'public'
),
(
  'Birthday Costume Website',
  'birthday-costume-website',
  'personal',
  'Catalog and booking site — gallery, online booking form, and customer testimonials.',
  'A costume rental business had no way to show its catalogue or accept bookings online.',
  'A catalogue site with a browsable gallery, an online booking form, and a testimonials section.',
  'Built the catalogue and gallery, the online booking form, and the testimonial display.',
  array['HTML/CSS','JavaScript','PHP'],
  'birthdayy.png',
  'https://github.com/k4yyy7/webjira.git',
  '',
  'Personal',
  '2025',
  false,
  'public'
),
(
  'Website Tailwind',
  'website-tailwind',
  'academic',
  'Responsive and minimal landing page built with Tailwind CSS.',
  'A landing page exercise focused on utility-first responsive layout.',
  'A clean, minimal, fully responsive landing page built with Tailwind utility classes.',
  'Designed and implemented the responsive landing page layout.',
  array['Tailwind CSS','HTML/CSS'],
  'portweb_tailwind.jpg',
  'https://github.com/k4yyy7/portweb_tailwind.git',
  '',
  'Academic',
  '2024',
  false,
  'public'
),
(
  'Food Store',
  'food-store',
  'academic',
  'Food ordering app with simple UI and fast search feature.',
  'A menu needed a fast way to find an item and place an order.',
  'A food ordering interface with a simple UI and a fast search across the menu.',
  'Implemented the ordering interface and the search feature.',
  array['HTML/CSS','JavaScript','PHP'],
  'food_store.png',
  '',
  'https://youtu.be/1lMKLd8uuho',
  'Academic',
  '2025',
  false,
  'public'
),
(
  'Laravel Cashier',
  'laravel-cashier',
  'academic',
  'Simple Laravel-based POS app with product and transaction management.',
  'A point-of-sale workflow needed product and transaction handling in one place.',
  'A Laravel POS application covering product management and transaction recording.',
  'Built the product management and transaction modules on Laravel.',
  array['Laravel','MySQL','PHP'],
  'kasir_laravel.png',
  '',
  'https://youtu.be/rzTZHgPnSvU',
  'Academic',
  '2025',
  false,
  'public'
),
(
  'Bank Sha',
  'bank-sha',
  'academic',
  'Digital banking app with transfer, balance check, and transaction history features.',
  'A banking flow exercise requiring transfers, balances, and a history view.',
  'A digital banking app supporting transfers, balance checks, and transaction history.',
  'Implemented the transfer flow, balance lookup, and transaction history.',
  array['HTML/CSS','JavaScript','PHP','MySQL'],
  'bank.png',
  '',
  'https://youtu.be/cKIrFStQUqo',
  'Academic',
  '2025',
  false,
  'public'
),
(
  'MedHub App',
  'medhub-app',
  'academic',
  'MedHub is a mobile app built with Dart and Flutter, enabling users to book doctor appointments easily across various specialties.',
  'Booking a doctor appointment meant calling around with no way to compare specialties.',
  'A mobile app that lists doctors by specialty and lets a patient book an appointment directly.',
  'Built the Flutter/Dart mobile application and the appointment booking flow.',
  array['Flutter','Dart','Firebase'],
  'medhub_app.png',
  'https://github.com/k4yyy7/website-Medhub.git',
  '',
  'Mobile',
  '2025',
  false,
  'public'
),
(
  'Doctor App',
  'doctor-app',
  'academic',
  'Doctor App simplifies online doctor consultations and appointments.',
  'Consultations required scheduling and information that patients usually got offline.',
  'An app that moves doctor consultation and appointment scheduling online.',
  'Implemented the consultation and appointment scheduling screens.',
  array['Flutter','Dart','Firebase'],
  'doctor.png',
  '',
  'https://youtu.be/cHzEQgSzgbM',
  'Mobile',
  '2025',
  false,
  'public'
)
on conflict (slug) do update set
  title        = excluded.title,
  category     = excluded.category,
  description  = excluded.description,
  problem      = excluded.problem,
  solution     = excluded.solution,
  contribution = excluded.contribution,
  technologies = excluded.technologies,
  thumbnail_url= excluded.thumbnail_url,
  github_url   = excluded.github_url,
  demo_url     = excluded.demo_url,
  status       = excluded.status,
  year         = excluded.year,
  featured     = excluded.featured;

-- ---------------------------------------------------------------------------
-- Seed the Builder's Log from the real project history
-- ---------------------------------------------------------------------------
insert into public.builder_logs (title, excerpt, content, category, tags, image_url, published)
select
  'Daily Safety Report System goes live',
  'The safety reporting web app I built during my internship at PT Sakura Java Indonesia moved into production use.',
  'Replaced the manual daily reporting process with a web app: admin CRUD, daily and monthly Chart.js visualisations, and Excel export for the safety department.',
  'Milestone',
  array['Laravel','MySQL','Internship'],
  'sakuraproject.png',
  true
where not exists (
  select 1 from public.builder_logs where title = 'Daily Safety Report System goes live'
);

insert into public.builder_logs (title, excerpt, content, category, tags, image_url, published)
select
  'Moved from PHP coursework to Laravel',
  'Spent a semester moving from plain PHP pages to Laravel, which changed how I structure every project.',
  'Learning MVC properly, then applying it to real client work: the safety reporting system and the complaint platform both use it.',
  'Learning',
  array['PHP','Laravel'],
  '',
  true
where not exists (
  select 1 from public.builder_logs where title = 'Moved from PHP coursework to Laravel'
);

insert into public.builder_logs (title, excerpt, content, category, tags, image_url, published)
select
  'Built MedHub — booking doctors across specialties',
  'A Flutter and Dart mobile app that lets patients browse doctors by specialty and book an appointment.',
  'The idea was simple: no more calling around. Pick a specialty, pick a doctor, book a slot.',
  'Project',
  array['Flutter','Dart','Firebase'],
  'medhub_app.png',
  true
where not exists (
  select 1 from public.builder_logs where title = 'Built MedHub — booking doctors across specialties'
);

-- ---------------------------------------------------------------------------
-- Seed the skills (same list the previous site showed)
-- ---------------------------------------------------------------------------
insert into public.skills (category, name, icon, position)
select * from (values
  ('Frontend Development','HTML5','code-2',1),
  ('Frontend Development','CSS3','code-2',2),
  ('Frontend Development','JavaScript','code-2',3),
  ('Frontend Development','Tailwind CSS','code-2',4),
  ('Frontend Development','Bootstrap','code-2',5),
  ('Backend Development','PHP','server',6),
  ('Backend Development','Laravel','server',7),
  ('Backend Development','Python','server',8),
  ('Backend Development','REST APIs','server',9),
  ('Database','MySQL','database',10),
  ('Database','Supabase','database',11),
  ('Database','PostgreSQL','database',12),
  ('Database','Firebase','database',13),
  ('Mobile Development','Flutter','smartphone',14),
  ('Mobile Development','Dart','smartphone',15),
  ('Tools & Workflow','Git','wrench',16),
  ('Tools & Workflow','GitHub','wrench',17),
  ('Tools & Workflow','VS Code','wrench',18),
  ('Tools & Workflow','Figma','wrench',19),
  ('Tools & Workflow','Postman','wrench',20),
  ('Tools & Workflow','npm','wrench',21)
) as t(category, name, icon, position)
where not exists (select 1 from public.skills);

-- ---------------------------------------------------------------------------
-- Seed the Coding Radio tracks from the two real MP3 files.
-- These are the repo-relative paths; they work as long as the files sit at
-- the site root (moth-to-a-flame.mp3 and theweeknd.mp3).
-- ---------------------------------------------------------------------------
insert into public.tracks (playlist_id, title, artist, album, audio_url, position)
select p.id, t.title, t.artist, t.album, t.audio_url, t.position
from (values
  ('coding-focus','Moth to a Flame','The Weeknd','After Hours','moth-to-a-flame.mp3',1),
  ('coding-focus','The Weeknd — Moth to a Flame','The Weeknd','After Hours','theweeknd.mp3',2)
) as t(slug, title, artist, album, audio_url, position)
join public.playlists p on p.slug = t.slug
where not exists (select 1 from public.tracks);

-- ---------------------------------------------------------------------------
-- Final aggregate refresh (still zero — revenue only appears from real data)
-- ---------------------------------------------------------------------------
select public.refresh_public_metrics();
