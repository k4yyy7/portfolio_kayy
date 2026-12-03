/* ============================================================
   KAYY.DEV — config.js
   Central configuration. Edit the two Supabase values below,
   then run the SQL migrations in /supabase/migrations.
   Leave them EMPTY to run in local (offline) mode.
   ============================================================ */

window.ARCHIVE_CONFIG = {
  /* ------------------------------------------------------------
     Supabase — project URL + anon/publishable key ONLY.
     NEVER put the service_role key in this file. It must stay
     server-side (Supabase Edge Function / server only).
     You find both at: Supabase Dashboard > Project Settings > API
     ------------------------------------------------------------ */
  supabaseUrl: 'https://yhvrcgscnttzwbnmijla.supabase.co',
  supabaseAnonKey: 'sb_publishable_TkfvfmebtnGV8Ta-5GhHcg_otJJwMT3',

  /* Financial target (Rupiah). Overridable from the admin panel
     via site_settings.financial_target. */
  financialTarget: 100000000,

  /* Show the public finance dashboard when Supabase is offline? */
  financePublic: true,

  /* Site */
  siteName: 'KAYY.DEV',
  siteTagline: 'Inside My Workspace.',
  brand: 'KAYY.DEV',
  business: 'CODE CODER KAYY',
  author: 'Naura Khairun Nisa',
};
