# THE BLACK ARCHIVE

A personal digital archive for **Naura Khairun Nisa** — full-stack developer, digital builder, entrepreneur.

Monochrome editorial site, a live revenue archive, a developer terminal, a persistent coding-radio player, and a private control room for managing everything — all backed by Supabase.

> The public site works **without any backend configuration**. Add Supabase and it upgrades itself to live data. It never invents numbers: without a connected database every financial figure reads `Rp0` and says so.

---

## 1. What was implemented

### Public site (`index.html`)

| Section | What it does |
| --- | --- |
| **Hero** | Full-screen, GSAP line-mask reveal of the headline, typed role line, live availability badge, three CTAs, scroll indicator, mouse spotlight (desktop only). |
| **About** | Dynamic `CURRENTLY:` panel, skill groups, experience timeline, hobbies, education facts. |
| **Project Vault** | 5 categories, live filter chips, text search, sort control, detail modal with problem / solution / contribution, tech tags, featured flag, gallery screenshots, GitHub + demo links. Reads `projects` from Supabase. |
| **The Money Archive** | Total revenue, monthly revenue, total orders, AOV, Rp100,000,000 goal bar, custom SVG revenue chart with crosshair tooltip, year/month filters, revenue history timeline, achievement milestones. Live via Supabase Realtime. |
| **Coding Radio** | Persistent mini-player (play / pause, prev, next, shuffle, repeat, volume, seek, elapsed time, queue, artwork, waveform), expandable full view, no autoplay, graceful failure on a broken file, track + volume persisted in `localStorage`. |
| **The Obsession Room** | 10 scroll-triggered editorial statements with an active-line indicator and a section progress bar, plus a live milestone counter tied to the real revenue goal. |
| **Builder's Log** | Chronological timeline of entries with categories, tags, images, and read-more. CRUD from the admin panel. |
| **Developer Terminal** | Press `` ` `` for a real shell. Commands: `help`, `about`, `projects`, `skills`, `experience`, `revenue`, `goal`, `music`, `contact`, `clear`, `whoami` — all returning **real** data. Typing animation, command history (↑/↓), suggestions, easter eggs. |
| **Skills & Tech Stack** | Grouped skills, no fake proficiency percentages. |
| **Contact** | Working form, copy-to-clipboard email, live clock, social links. |
| **Business Card** | The original draggable / tilting digital card, kept and improved — live profile data, drag, 3D tilt, JSON download. |

### Global features

- **Command palette** — `Ctrl` / `⌘` + `K`, 13 commands, fuzzy filter.
- Custom cursor, reading-progress bar, scroll-to-top, smooth reveals, `prefers-reduced-motion` support, keyboard accessibility.
- `404.html` — branded not-found page.
- **Live stats everywhere** — hero revenue, project count, vault count, all pulled from the database when connected.

### Private Control Room (`admin/`)

A separate, unlinked admin area. **There is no admin link anywhere in the public navigation.**

- **Supabase Auth** login with a session guard; non-admins get an "Access denied" page.
- 7 views: **Dashboard**, **Projects**, **Finance**, **Music**, **Builder's Log**, **Profile**, **Settings**.
- Full CRUD on projects, transactions, playlists, tracks, logs, skills, experience, and profile.
- File uploads straight to Supabase Storage.
- Live refresh via a Realtime channel.
- Settings include **show public revenue on/off** and the **financial target**.

### Supabase architecture

10 tables, RLS enabled on every one of them, and a hard public/private split:

```
PRIVATE (never readable by the public site)
  transactions        ← client names, amounts, notes
  profiles            ← one row per auth user, holds is_admin

PUBLIC AGGREGATE (maintained by a SECURITY DEFINER trigger)
  public_metrics          ← totals only
  public_revenue_monthly  ← per-month totals only
  public_milestones       ← achievement titles + amounts
```

`refresh_public_metrics()` runs on every transaction write and recomputes the aggregates. The public site has **no policy** that lets it read `transactions`. The only numbers it can ever see are sums and counts.

Other tables: `projects`, `playlists`, `tracks`, `builder_logs`, `skills`, `experience`, `site_settings`.

Storage buckets: `project-images`, `project-gallery`, `music-files` (public read) and `profile-assets` (private, admin-only).

---

## 2. New and modified files

### New

```
admin/
  index.html                  Control Room shell
  login.html                  Auth screen
  admin-auth.js               Login / session guard
  admin.js                    All 7 admin views, CRUD, uploads
assets/css/admin.css          Control Room styles
assets/js/brand.js            GitHub / LinkedIn / Instagram / YouTube icons
supabase/migrations/
  001_initial_schema.sql      Tables, RLS, triggers, Realtime
  002_admin_setup.sql         Grants is_admin + auto profile creation
  003_storage.sql             Buckets and storage policies
  004_seed_projects.sql       Imports your real projects
404.html                      Branded 404
index-legacy.html             Your original index.html, preserved
README.md                     This file
```

### Modified

```
index.html                    Rebuilt as the Black Archive. Your old version is index-legacy.html.
assets/js/config.js           Supabase URL + anon key (currently empty)
assets/js/data.js             Supabase client, seed data, queries, Realtime
assets/js/main.js             Boot, hero, profile, settings, section wiring
assets/js/finance.js          Money Archive — metrics, SVG chart, filters, history
assets/js/obsession.js        Obsession Room + live milestone counter
assets/js/music.js            Coding Radio — player, queue, persistence
assets/js/terminal.js         Developer terminal (fixed: Enter no longer reloads the page)
assets/js/projects.js         Project Vault — filter, search, sort, modal
assets/js/ui.js               Cursor, palette, nav, reveals, toasts
assets/js/logs.js             Builder's Log
assets/js/bizcard.js          Draggable business card (kept and improved)
assets/css/theme.css          Monochrome design tokens
assets/css/layout.css         Layout primitives
assets/css/sections.css       Section-specific layout
assets/css/components.css     Cards, chart, timeline, terminal, palette, radio
supabase/migrations/001_initial_schema.sql   Added the public_profile view
```

### Untouched (preserved exactly)

`projects.html`, `card.html`, `portweb.html`, `pll.html`, `myportweb.html`, `index1.html`, `1.html`, `pl.css`, `pl.js`, `images/`, every image at the repo root (`sakuraproject.png`, `medhub_app.png`, `me.jpeg`, `birthday.png`, …), and both MP3 files.

---

## 3. Running the SQL migrations

1. Create a project at [supabase.com](https://supabase.com) (the free tier is fine).
2. Open **SQL Editor → New query**.
3. Run these files **in order**, one at a time, clicking *Run* after each:

   | Order | File | What it does |
   | --- | --- | --- |
   | 1 | `supabase/migrations/001_initial_schema.sql` | All 10 tables, enums, indexes, RLS policies, the `is_admin()` helper, the `refresh_public_metrics()` trigger, Realtime publication, and the default playlists. |
   | 2 | `supabase/migrations/002_admin_setup.sql` | Grants `is_admin` to your account (edit the email first) and auto-creates a profile row for every new auth user. |
   | 3 | `supabase/migrations/003_storage.sql` | Creates the four storage buckets and their policies. |
   | 4 | `supabase/migrations/004_seed_projects.sql` | Imports your real projects from the old site so the vault is populated immediately. |

4. Migrations are idempotent — re-running them is safe.

> **Or use the CLI** (if you have it installed):
> ```bash
> supabase link --project-ref YOUR_PROJECT_REF
> supabase db push
> ```
> Or simply paste each file into the SQL Editor. That's fine for four files.

---

## 4. Environment configuration

Only **two** values need to be set, and they go in `assets/js/config.js`:

```js
window.ARCHIVE_CONFIG = {
  supabaseUrl: 'https://YOUR-PROJECT-REF.supabase.co',
  supabaseAnonKey: 'eyJhbGciOi...',   // the anon / publishable key
  financialTarget: 100000000,
  ...
};
```

Find both at **Supabase Dashboard → Project Settings → API**.

**Leave them empty and the site runs in local mode** — real seeded project data, zeroed finances with an explicit "Supabase not connected" notice.

### About keys — read this

- The frontend uses **only** the anon/publishable key. That key is designed to be public; Row Level Security is what protects your data.
- **Never** put the `service_role` key in any file that ships to the browser. It bypasses RLS entirely. It is only needed if you later add a server-side function (e.g. emailing invoices) — and it belongs in a server environment variable, never in `config.js`.
- The private `transactions` table has **no** public read policy. Even with the anon key, nobody can read your client names, amounts, or notes from the browser.

---

## 5. Creating your first admin account

1. In Supabase Dashboard go to **Authentication → Users → Add user**.
2. Enter your email and a password. Tick **Auto Confirm User**.
3. Open `supabase/migrations/002_admin_setup.sql`, replace `YOUR_EMAIL_HERE@example.com` with that exact email, and run it in the SQL Editor.
4. Verify:
   ```sql
   select id, email, is_admin from public.profiles where is_admin = true;
   ```
5. Visit **`/admin/login.html`** (e.g. `https://your-domain.com/admin/login.html`) and sign in.

The `is_admin` flag can only be granted by SQL in the dashboard — the website can never set it. There is no admin link in the public site.

---

## 6. Adding your first revenue transaction

1. Sign in at `/admin/login.html`.
2. Open **Finance** in the sidebar.
3. Click **ADD TRANSACTION**.
4. Fill in:
   - **Reference** — e.g. `INV-001`
   - **Client name** — private, never shown publicly
   - **Amount** — in Rupiah, plain number (`15000000` = Rp15,000,000)
   - **Type** — `full_payment`, `down_payment`, `refund`, or `adjustment`
   - **Status** — `completed`, `pending`, or `cancelled`
   - **Date** and optional **notes**
5. Save.

The `refresh_public_metrics()` trigger fires automatically and updates `public_metrics`, `public_revenue_monthly`, and `public_milestones`. The public site picks the change up over Realtime within a second or two — no refresh needed.

**The counting rules, so the numbers mean something:**
- Only `payment_status = 'completed'` counts toward revenue, orders, and AOV.
- A `refund` **subtracts** from the total.
- An `adjustment` **adds** to the total.
- `pending` and `cancelled` are recorded but never counted.

---

## 7. Adding a new project

**Via the Control Room (recommended):**
1. `/admin/login.html` → **Projects** → **ADD PROJECT**.
2. Fill in title, category, year, description, the problem it solves, your solution, your specific contribution, tech stack (comma-separated), thumbnail image, gallery screenshots, GitHub URL, demo URL, status, visibility, and the featured flag.
3. **Visibility = Public** puts it in the vault. **Hidden** keeps it in the admin only.
4. Save — it appears on the site immediately.

**Via SQL:**
```sql
insert into public.projects
  (title, slug, category, year, description, problem, solution, contribution,
   technologies, thumbnail_url, github_url, demo_url, status, visibility, featured)
values
  ('My New Project', 'my-new-project', 'client', '2026',
   'Short one-line summary.',
   'The problem it solves.',
   'How you solved it.',
   'What you personally built.',
   array['Laravel','MySQL'],
   'myproject.png', 'https://github.com/k4yyy7/MyNewProject', '', 'Live',
   'public', false);
```

`slug` must be unique. Images can be uploaded through the admin panel (→ `project-images` / `project-gallery` buckets) or referenced by path from the repo root, as your existing projects do.

---

## 8. Uploading music

**Via the Control Room:**
1. `/admin/login.html` → **Music**.
2. **NEW PLAYLIST** to create a playlist, then **ADD TRACK** inside it.
3. Upload the audio file — it goes to the `music-files` bucket and the public URL is written into the track.
4. Set title, artist, album, and position. Save.

**Via SQL:**
```sql
insert into public.playlists (name, slug, position) values ('Deep Focus', 'deep-focus', 1);

insert into public.tracks (playlist_id, title, artist, album, audio_url, position)
select id, 'Track Title', 'Artist', 'Album',
       'https://YOUR-PROJECT-REF.supabase.co/storage/v1/object/public/music-files/track.mp3',
       0
  from public.playlists where slug = 'deep-focus';
```

Audio limits: 25 MB per file, `audio/mpeg`, `audio/mp3`, `audio/wav`, `audio/ogg`, `audio/mp4`, `audio/aac`.

Your two existing MP3s (`theweeknd.mp3`, `moth-to-a-flame.mp3`) are already wired into the **Coding Focus** playlist as the local seed, so the radio plays them with no Supabase setup at all.

> **Note:** `moth-to-a-flame.mp3` in the repo is 0 bytes. The player detects the load failure, tells you the track could not be loaded, and skips to the next one automatically. Replace the file with a real MP3 and it will play normally.

---

## 9. Deploying

It's a static site — no build step, no bundler, no Node runtime required. Any static host works.

### Netlify (drag and drop)
1. Go to [app.netlify.com/drop](https://app.netlify.com/drop).
2. Drag the project folder onto the page.
3. Done. Your site is live at a generated URL.

### Netlify / Vercel from Git
1. Push the repo to GitHub.
2. **Netlify:** *Add new site → Import an existing project* → pick the repo. Build command: *(leave empty)*. Publish directory: `.`.
3. **Vercel:** *Add New → Project* → import the repo. Framework preset: *Other*. Build command: *(leave empty)*. Output directory: `.`.

### GitHub Pages
1. Repo → **Settings → Pages** → Source: *Deploy from a branch* → `main` / `root`.
2. It publishes at `https://USER.github.io/REPO/`.
3. If you use a subpath, update the asset paths in `index.html` and `admin/*.html` from `assets/...` to `REPO/assets/...`.

### Any web server (Apache / Nginx)
Copy the files to the web root. Nothing else is required — there is no server-side component.

**After deploying:**
- Point the domain's DNS at the host.
- Set `supabaseUrl` and `supabaseAnonKey` in `assets/js/config.js` before uploading the final version.
- In Supabase Dashboard → **Authentication → URL Configuration**, add your production URL to **Site URL** and **Redirect URLs** so the admin login works on that domain.

---

## Local development

```bash
# any static server works
python -m http.server 8000
# → http://localhost:8000
```

Opening `index.html` directly via `file://` also works, but a local server is recommended so Supabase requests aren't blocked by CORS.

---

## Security model

| Surface | Protection |
| --- | --- |
| `transactions` | No public read policy. Visible only to authenticated admins. |
| `profiles` | No anonymous read policy. The public site reads the `public_profile` VIEW, which returns one row and no `is_admin` flag. |
| `public_metrics` / `public_revenue_monthly` / `public_milestones` | Aggregate only — sums, counts, and milestone titles. No client data. |
| `is_admin` | Granted only by SQL. The client API cannot write it. |
| Admin routes | Supabase Auth session + `is_admin` check on every view. |
| `profile-assets` bucket | Private bucket, admin-only read/write. |
| Frontend keys | Anon key only. The `service_role` key is never used in the browser. |

---

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `Ctrl` / `⌘` + `K` | Command palette |
| `` ` `` | Developer terminal |
| `Esc` | Close palette / terminal / modal |
| `↑` / `↓` | Terminal command history |
