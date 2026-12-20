// Applies every migrations/NNN_name.sql file that hasn't run yet, in order, each in its own transaction.
// Usage:  npm run migrate
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

(async () => {
  const db = new Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();
  await db.query('CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())');
  const done = new Set((await db.query('SELECT name FROM schema_migrations')).rows.map((r) => r.name));
  const dir = path.join(__dirname, '..', 'migrations');
  const files = fs.readdirSync(dir).filter((f) => /^\d+_.+\.sql$/.test(f)).sort();
  let ran = 0;
  for (const f of files) {
    if (done.has(f)) continue;
    process.stdout.write(`Applying ${f} … `);
    try {
      await db.query('BEGIN');
      await db.query(fs.readFileSync(path.join(dir, f), 'utf8'));
      await db.query('INSERT INTO schema_migrations (name) VALUES ($1)', [f]);
      await db.query('COMMIT');
      console.log('done');
      ran++;
    } catch (e) {
      await db.query('ROLLBACK');
      console.log('FAILED\n', e.message);
      process.exit(1);
    }
  }
  console.log(ran ? `${ran} migration(s) applied.` : 'Database is up to date.');
  await db.end();
})().catch((e) => { console.error(e.message); process.exit(1); });
