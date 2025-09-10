import fs from 'fs/promises';
import path from 'path';
import db from './db.js';

const MIGRATIONS_DIR = new URL('./migrations', import.meta.url).pathname;

async function ensureMigrationsTable() {
  await db.query(`CREATE TABLE IF NOT EXISTS migrations (
    id SERIAL PRIMARY KEY,
    name TEXT UNIQUE NOT NULL,
    run_at TIMESTAMP NOT NULL DEFAULT now()
  )`);
}

async function getAppliedMigrations() {
  const { rows } = await db.query('SELECT name FROM migrations ORDER BY id');
  return rows.map(r => r.name);
}

async function runMigrations() {
  await ensureMigrationsTable();
  const files = (await fs.readdir(MIGRATIONS_DIR)).filter(f => f.endsWith('.sql')).sort();
  const applied = await getAppliedMigrations();
  for (const file of files) {
    if (!applied.includes(file)) {
      const sql = await fs.readFile(path.join(MIGRATIONS_DIR, file), 'utf8');
      await db.query('BEGIN');
      try {
        await db.query(sql);
        await db.query('INSERT INTO migrations (name) VALUES ($1)', [file]);
        await db.query('COMMIT');
        console.log(`Applied migration: ${file}`);
      } catch (err) {
        await db.query('ROLLBACK');
        throw new Error(`Error in migration ${file}: ${err.message}`);
      }
    }
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runMigrations().then(() => {
    console.log('All migrations applied');
    process.exit(0);
  }).catch(err => {
    console.error(err);
    process.exit(1);
  });
}

export { runMigrations };
