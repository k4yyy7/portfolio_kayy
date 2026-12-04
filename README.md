# KAYY.DEV — Inside My Workspace

The workspace of **Naura Khairun Nisa** — full-stack developer, digital builder, entrepreneur.

A portfolio rebuilt as a working IDE: title bar, activity bar, file explorer, editor tabs and panes, a bottom panel with a real terminal, and a status bar. Inside it live the real projects, the real revenue archive, the coding radio, the obsession room and the builder's log — all backed by Supabase, all honest.

> The public site works **without any backend configuration**. Add Supabase and it upgrades itself to live data. It never invents numbers: without a connected database every financial figure reads `Rp0` and says so.

---

## 1. The workspace

```
┌────────────────────────────────────────────────────────────┐
│ titlebar   KAYY.DEV · inside-my-workspace · ⌘K · clock     │
├──────┬──────────────┬─────────────────────────────────────┤
│      │              │ tabs   welcome.md ×  about.js ×      │
│ act  │  EXPLORER    ├─────────────────────────────────────┤
│ bar  │  KAYY.DEV/   │                                     │
│      │  ├ welcome.md│   pane — one open file at a time    │
│      │  ├ about.js  │                                     │
│      │  └ projects/ │                                     │
├──────┴──────────────┴─────────────────────────────────────┤
│ panel   TERMINAL │ OUTPUT │ PROBLEMS │ TIMELINE            │
├────────────────────────────────────────────────────────────┤
│ statusbar  KAYY.DEV · welcome.md · Markdown · Local mode   │
└────────────────────────────────────────────────────────────┘
```

### Explorer → pane map

Every entry in the tree opens a real pane. Clicking a project category opens the vault pre-filtered.

| Explorer entry | Pane | What it holds |
| --- | --- | --- |
| `welcome.md` | Hero | Headline reveal, typed role line, the three CTAs, the stat strip, the gravity-drop identity card and the `const kayy = {…}` code block. |
| `about.js` | About | Profile, current focus, skill groups, facts, portrait. |
| `experience.js` | Experience | The real experience entries as a timeline. |
| `projects/client-projects.js` | Project Vault | Client projects (vault pre-filtered to *Client*). |
| `projects/academic-projects.js` | Project Vault | Academic projects. |
| `projects/personal-projects.js` | Project Vault | Personal projects. |
| `projects/experiments.js` | Project Vault | Experiments. |
| `skills.json` | Skills | 21 real skills in 5 groups — no invented proficiency scores. |
| `business.js` | Money Archive | Revenue per semester, semester filters, SVG chart, history, milestones. |
| `my-team.js` | My AI Squad | Claude, ChatGPT, BlackBox AI, Antigravity — the four tools actually used. |
| `music/coding-radio.js` | Coding Radio | The album, the collections and the full transport. |
| `mindset.js` | Obsession Room | The 10 real statements with a progress bar and active-line marker. |
| `journal.js` | Builder's Log | Log entries with categories, tags and images. |
| `contact.js` | Contact | Working form, copy-to-clipboard email, live clock, socials. |
| `settings.json` | Settings | Site info, mode, credits. |

The activity bar shortcuts (`Ctrl`/`⌘` + `K` palette included) jump to the same panes.

### The bottom panel

| Tab | Content |
| --- | --- |
| **TERMINAL** | A real shell. One command core, two surfaces: the floating overlay and the panel. |
| **OUTPUT** | Real state: data source, mode, project and skill counts, last sync. |
| **PROBLEMS** | Real findings only — e.g. "Supabase is not configured", "moth-to-a-flame.mp3 is 0 bytes". Never invented errors. |
| **TIMELINE** | The builder's log entries. |

### Terminal commands

`help` · `about` · `projects` · `skills` · `experience` · `revenue` · `business` · `team` · `goal` · `music` · `contact` · `whoami` · `ls` · `cat` · `history` · `date` · `clear` · `exit` · `fortune` · `hello` · `sudo hire-kayy`

Every command returns **real** data from the seed or from Supabase.

### New interactive pieces

- **The Fallen Identity Card** — `assets/js/identity-card.js`. A gravity drop (fall, decreasing bounces, settle with a slight rotation), then a soft dynamic shadow, a gentle float and a desktop 3D tilt. Real name, real role, `KAYY-001`, real skills only.
- **My AI Squad** — `assets/js/ai-squad.js`. The four tools, as interactive cards. No claim of partnership and no autonomous-agent claims.
- **Auto Explore** — `assets/js/auto-explore.js`. A guided tour that opens the files in sequence with pause/stop, a progress bar, and auto-pause on manual scroll, touch, file selection, modal or terminal use.
- **The Coding Radio** — persistent mini player: play/pause, prev/next, shuffle, repeat, volume, seek, queue, expandable view, no autoplay, graceful skip on a broken file, track + volume persisted in `localStorage`. It docks away while you scroll down and returns when you scroll back up.
- **The Album** — `assets/js/album.js`, the Coding Radio pane. One album holding every track that exists, with the full transport: click a row to play, prev/next, repeat one/all/off, shuffle, a seekable progress bar, volume and mute, elapsed/total time, a Playing/Paused/Finished/Unavailable status and a small visualizer. It renders the engine in `assets/js/music.js` — the dock and the album share one `<audio>` element, so two tracks can never play at once. Repeat one replays the track, repeat all wraps to the first track after the last, shuffle never repeats the current track, and with every repeat mode off the album finishes and stops.

---

## 2. Keyboard shortcuts

| Key | Action |
| --- | --- |
| `Ctrl` / `⌘` + `K` | Command palette |
| `Ctrl` / `⌘` + `B` | Toggle the file explorer |
| `Ctrl` / `⌘` + `J` | Toggle the bottom panel |
| `` ` `` | Developer terminal |
| `Esc` | Close palette / terminal / modal / panel |
| `↑` / `↓` | Terminal command history |

Shortcuts are ignored while you are typing in an input or textarea.

---

## 3. Responsive behaviour

The workspace is re-composed per width, not simply shrunk.

| Width | Layout |
| --- | --- |
| ≥ 1200 px | Full shell: activity bar, explorer, tabs, editor, panel, status bar. |
| 1024–1199 px | Tighter explorer, single-column hero so the call-to-action stays clear of the floating player. |
| 768–1023 px | Explorer becomes an overlay drawer with a scrim; the editor keeps priority. |
| ≤ 767 px | Mobile workspace: the activity bar becomes a horizontal strip, the tabs scroll sideways, one pane at a time, the radio collapses to a compact bar, and the floating buttons shrink so they never cover the content. |
| ≤ 379 px | Names truncate, controls stay tappable, no horizontal scroll. |
| Short screens (≤ 820 px tall) | The hero tightens its rhythm instead of hiding behind the player. |

Verified at **1440 / 1024 / 768 / 390 / 360** — no horizontal overflow, and the hero buttons, stat strip and player never overlap.

---

## 4. File layout

### New

```
assets/css/workspace.css      The IDE shell: title bar, activity bar, tree, tabs, panes, panel, status bar, hero, id card, squad, auto explore
assets/css/responsive.css      The re-composed layouts per width
assets/js/workspace.js         Tree, tabs, panes, shortcuts, localStorage state
assets/js/identity-card.js     Gravity-drop identity card
assets/js/ai-squad.js          My AI Squad pane
assets/js/auto-explore.js      Auto Explore guided tour
assets/js/album.js             The Album pane — the radio pane's full player, rendered from the shared engine
qa/workspace-check.js          Playwright QA suite for the workspace shell
robots.txt                     Allows the site, blocks /admin
.env.example                   Placeholders for the two Supabase values
```

### Modified

```
index.html                    Rebuilt as the workspace shell. The old scroll version is index-legacy.html.
assets/css/theme.css          IDE design tokens (#0D1117 palette + syntax accents)
assets/js/config.js           Supabase URL + anon key, brand strings, financial target
assets/js/data.js             Supabase client, seed data (incl. the semester revenue record), queries, Realtime, AI squad seed
assets/js/main.js             Boot, hero, profile, settings, pane wiring
assets/js/finance.js          Money Archive — semester metrics, SVG chart, filters, history
assets/js/music.js            Coding Radio — the single playback engine (one <audio>), queue, docking, persistence
assets/js/obsession.js        Obsession Room, now pane-scoped
assets/js/projects.js         Project Vault — filter, search, sort, modal
assets/js/terminal.js         Terminal core shared by the overlay and the panel
assets/js/ui.js               Cursor, palette, reveals, toasts
404.html                      KAYY.DEV branded 404
admin/index.html              Control Room shell (KAYY.DEV branding)
admin/login.html              Auth screen
```

### Untouched (preserved exactly)

`projects.html`, `card.html` (and its business-card JSON), `assets/js/bizcard.js`, `portweb.html`, `pll.html`, `myportweb.html`, `index1.html`, `1.html`, `pl.css`, `pl.js`, `images/`, every image at the repo root (`sakuraproject.png`, `medhub_app.png`, `me.jpeg`, `birthday.png`, …), and both MP3 files.

---

## 5. Configuration

The Supabase project is connected. These two values are already set in `assets/js/config.js`:

```js
window.ARCHIVE_CONFIG = {
  supabaseUrl: 'https://yhvrcgscnttzwbnmijla.supabase.co',
  supabaseAnonKey: 'sb_publishable_...',   // the publishable (anon) key
  financialTarget: 100000000,
  ...
};
```

They live at **Supabase Dashboard → Project Settings → API**.

**Empty them and the site runs in local mode** — real seeded project data, the seeded semester revenue record with an explicit "Supabase not connected" notice. `.env.example` documents the same two values for deployments that inject environment variables.

The site probes the database on load. If the project is reachable but the SQL migrations have not been run, it says so in the **PROBLEMS** panel and keeps running on the local seed instead of failing.

### About keys — read this

- The frontend uses **only** the publishable (anon) key. That key is designed to be public; Row Level Security is what protects your data.
- **Never** put the `secret` / `service_role` key in any file that ships to the browser. It bypasses RLS entirely. It is only needed if you later add a server-side function (e.g. emailing invoices) — and it belongs in a server environment variable, never in `config.js`.
- The private `transactions` table has **no** public read policy. Even with the publishable key, nobody can read your client names, amounts, or notes from the browser.

### What still needs your attention

| Item | Where | Why |
| --- | --- | --- |
| `moth-to-a-flame.mp3` is 0 bytes | repo root | The player detects it and skips the track. Replace the file with a real MP3. |
| Change the admin password | Supabase Dashboard → Authentication → Users | The first password was set once and should be replaced with your own. |
| Apply `007_revenue_periods.sql` | Supabase → SQL Editor | Until it runs, the site shows the seeded semester record and the admin shows it read-only. |

---

## 6. Running the SQL migrations

1. Create a project at [supabase.com](https://supabase.com) (the free tier is fine).
2. Open **SQL Editor → New query**.
3. Run these files **in order**, one at a time, clicking *Run* after each:

   | Order | File | What it does |
   | --- | --- | --- |
   | 1 | `supabase/migrations/001_initial_schema.sql` | All 12 tables, enums, indexes, RLS policies, the table privileges, the `is_admin()` helper, the `refresh_public_metrics()` trigger, Realtime publication, and the default playlists. |
   | 2 | `supabase/migrations/002_admin_setup.sql` | Grants `is_admin` to your account (edit the email first) and auto-creates a profile row for every new auth user. |
   | 3 | `supabase/migrations/003_storage.sql` | Creates the four storage buckets and their policies. |
   | 4 | `supabase/migrations/004_seed_projects.sql` | Imports your real projects from the old site so the vault is populated immediately. |
   | 5 | `supabase/migrations/005_seed_experience.sql` | Imports the real experience entries so the Control Room shows them. |
   | 6 | `supabase/migrations/006_seed_web_gift_packages.sql` | Imports the private web gift packages. |
   | 7 | `supabase/migrations/007_revenue_periods.sql` | The semester revenue model: `revenue_periods`, `revenue_sources`, the `public_revenue_periods` view, and the period-based metrics refresh. |

4. Migrations are idempotent — re-running them is safe.

> **Or run them from a terminal** (needs a Supabase personal access token from
> <https://supabase.com/dashboard/account/tokens>):
>
> ```bash
> SUPABASE_ACCESS_TOKEN=sbp_... SUPABASE_PROJECT_REF=yhvrcgscnttzwbnmijla \
>   node supabase/run-migrations.mjs
> ```
>
> The token is read from the environment only — it is never written to a file.

> **Or use the CLI** (if you have it installed):
> ```bash
> supabase link --project-ref YOUR_PROJECT_REF
> supabase db push
> ```
> Or simply paste each file into the SQL Editor. That's fine for four files.

---

## 7. The admin account

One account already exists: **naurak688@gmail.com**, confirmed and flagged `is_admin`. Sign in at
**https://k4yyy7.github.io/portfolio_kayy/admin/login.html**.

To create another one:

1. In Supabase Dashboard go to **Authentication → Users → Add user**.
2. Enter your email and a password. Tick **Auto Confirm User**.
3. Open `supabase/migrations/002_admin_setup.sql`, replace `YOUR_EMAIL_HERE@example.com` with that exact email, and run it in the SQL Editor.
4. Verify:
   ```sql
   select id, email, is_admin from public.profiles where is_admin = true;
   ```
5. Visit **`/admin/login.html`** and sign in.

The `is_admin` flag can only be granted by SQL — the website can never set it. **There is no admin link anywhere in the public site**; the Control Room is reachable only by direct URL.

---

## 8. Recording revenue

Revenue is published as a **semester journey**, not as one lump sum. Three layers, each with a different audience:

| Layer | Table | Visible to | Holds |
| --- | --- | --- | --- |
| Semester records | `revenue_periods` | public (via `public_revenue_periods`) | one row per semester (or semester pair), its date range, its amount, and whether it is `recorded` or `upcoming` |
| Income composition | `revenue_sources` | admins only | where the money came from — pure coding, internship, school work, other freelance |
| Transaction ledger | `transactions` | admins only | the private order detail behind each period |

**Public totals are computed from the semester records**, never typed in by hand: the total is the sum of the `recorded` periods, the current-period figure is the period containing today, the semester count is the number of semesters covered, and the average is total ÷ semesters. Edit a semester row and every number on the public site moves with it.

**Semester 1–2 is a single row**, because that is how the income was reported. It is never split without a reason.

To record a new period:

1. Sign in at `/admin/login.html`.
2. Open **Finance** in the sidebar.
3. In **Semester Records**, click **ADD PERIOD** and fill in the semester, its date range, the amount, and the status.
4. Save.

Set the status to `upcoming` for a period that has not been earned yet — it stays in the list as an empty state, and it contributes nothing to the total.

To add the private detail behind a period, use **ADD TRANSACTION** in the same view. The `refresh_public_metrics()` trigger fires automatically and updates `public_metrics`, `public_revenue_periods`, and `public_milestones`. The public site picks the change up over Realtime within a second or two — no refresh needed.

**The counting rules, so the numbers mean something:**
- A semester record counts only when its status is `recorded`.
- `upcoming` periods are shown but never counted.
- In the private ledger, only `payment_status = 'completed'` counts.
- A `refund` **subtracts** from the total.
- An `adjustment` **adds** to the total.
- `pending` and `cancelled` are recorded but never counted.

---

## 9. Adding a new project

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

## 10. Uploading music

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

## 11. Deploying

**Live site:** <https://k4yyy7.github.io/portfolio_kayy/> — GitHub Pages, built from the `feat/kayy-workspace` branch. Push to that branch and the site updates within a minute.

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

## 12. Local development

```bash
# any static server works
python -m http.server 8000
# → http://localhost:8000
```

Opening `index.html` directly via `file://` also works, but a local server is recommended so Supabase requests aren't blocked by CORS.

### Browser QA

Playwright is installed globally, not in the repo, so the check script runs against the global module path and an explicit Chromium binary:

```bash
NODE_PATH="C:/Users/Lenovo/AppData/Roaming/npm/node_modules" node qa/workspace-check.js
```

The suite covers the shell, the explorer, tab open/close/switch, pane routing, the panel terminal, the palette, the identity card, the radio, the album player (play/pause, next/previous, repeat, shuffle, seek, volume, mute, click-to-play and the broken-file skip), the AI squad, the money zero-state, auto explore, the keyboard shortcuts, the console-error scan and horizontal overflow at all five widths. It writes its screenshots to `qa/screenshot-<width>.png` (git-ignored).

---

## 13. Security model

| Surface | Protection |
| --- | --- |
| `transactions` | No public read policy. Visible only to authenticated admins. |
| `profiles` | No anonymous read policy. The public site reads the `public_profile` VIEW, which returns one row and no `is_admin` flag. |
| `public_metrics` / `public_revenue_periods` / `public_milestones` | Aggregate only — sums, counts, semester totals, and milestone titles. No client data. |
| `revenue_periods` | Public read only through `public_revenue_periods`, and only when `site_settings.public_revenue` is on. |
| `revenue_sources` | No public read policy. The income composition is admin-only. |
| `is_admin` | Granted only by SQL. The client API cannot write it. |
| Admin routes | Supabase Auth session + `is_admin` check on every view. |
| `profile-assets` bucket | Private bucket, admin-only read/write. |
| Frontend keys | Anon key only. The `service_role` key is never used in the browser. |

The public workspace never exposes customer names, phone numbers, order details, payment proofs or bank information — only aggregates, and only completed, paid transactions.
