/* Applies the SQL migrations in supabase/migrations to a Supabase project.
 *
 *   SUPABASE_ACCESS_TOKEN=<personal access token> \
 *   SUPABASE_PROJECT_REF=yhvrcgscnttzwbnmijla \
 *   node supabase/run-migrations.mjs
 *
 * The token is read from the environment only — it is never written to a file.
 * Migrations are idempotent, so re-running them is safe.
 */
import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const DIR = join(HERE, 'migrations');

const TOKEN = process.env.SUPABASE_ACCESS_TOKEN;
const REF = process.env.SUPABASE_PROJECT_REF;

if (!TOKEN || !REF) {
  console.error('Set SUPABASE_ACCESS_TOKEN and SUPABASE_PROJECT_REF first.');
  process.exit(1);
}

const files = (await readdir(DIR)).filter((f) => f.endsWith('.sql')).sort();

for (const file of files) {
  const sql = await readFile(join(DIR, file), 'utf8');
  process.stdout.write(`→ ${file} … `);
  const res = await fetch(`https://api.supabase.com/v1/projects/${REF}/database/query`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query: sql }),
  });
  const body = await res.text();
  if (!res.ok) {
    console.log('FAILED');
    console.log(body);
    process.exit(1);
  }
  console.log('ok');
}

console.log('\nAll migrations applied.');
