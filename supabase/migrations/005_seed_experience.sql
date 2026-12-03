-- ============================================================================
-- 005_seed_experience.sql
-- Imports the real experience entries from the site's local seed so the
-- Control Room shows them and they can be edited from there.
-- Idempotent: an entry is skipped when it is already there.
-- ============================================================================

insert into public.experience
  (role, organization, location, period, kind, highlights, technologies, sort_order)
select v.role, v.organization, v.location, v.period, v.kind,
       v.highlights, v.technologies, v.sort_order
from (values
  ('PPIC Delivery & Web Developer Intern', 'PT Sakura Java Indonesia', 'Cikarang, West Java', '2025', 'Current', array['Developing Safety Item Reporting Website to digitalize manual reporting processes', 'Built Admin CRUD system with daily & monthly data visualization using Chart.js', 'Implemented Export to Excel feature for safety department reporting workflows', 'Managing delivery notes (Surat Jalan) and assisting logistics operations']::text[], array['Laravel', 'MySQL', 'Chart.js', 'PHPExcel', 'Tailwind']::text[], 0),
  ('Software Engineering Speaker', 'IDN Teaching · Hidayatunnajah School', 'Bekasi', '2025', 'Speaking', array['Presented on Software Engineering career paths and tech industry landscape', 'Introduced foundational skills & technical requirements for IT careers to students', 'Inspired students toward digital and programming skills development']::text[], array['Public Speaking', 'Mentoring', 'Education']::text[], 1),
  ('Software Engineering Student', 'Politeknik IDN Bogor', 'Bogor', '2024', 'Education', array['Specializing in web and mobile development — Laravel, Flutter, modern frameworks', 'Maintaining GPA of 3.85 across all semesters', 'Building 6+ projects spanning web apps, mobile apps, and client websites']::text[], array['Laravel', 'Flutter', 'JavaScript', 'MySQL', 'Git']::text[], 2),
  ('Security Division Member', 'Pondok Hamalatul Qur''an', 'Karawang', '2020', 'Organization', array['Managed event security and discipline for school activities', 'Developed leadership and organizational skills in high-pressure environments', 'Coordinated team logistics and scheduling for events']::text[], array['Leadership', 'Teamwork', 'Organization']::text[], 3)
) as v(role, organization, location, period, kind, highlights, technologies, sort_order)
where not exists (
  select 1 from public.experience e
   where e.organization = v.organization and e.role = v.role
);
