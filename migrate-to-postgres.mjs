// One-off migration: local MySQL (or SQLite) -> PostgreSQL (Supabase)
// Usage: set DATABASE_URL in .env, then run: node migrate-to-postgres.mjs
import 'dotenv/config'
import pg from 'pg'
import mysql from 'mysql2/promise'
import { DatabaseSync } from 'node:sqlite'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DATABASE_URL = process.env.DATABASE_URL || process.env.SUPABASE_DB_URL
if (!DATABASE_URL) {
  console.error('DATABASE_URL is not set. Add it to .env first.')
  process.exit(1)
}

const pool = new pg.Pool({
  connectionString: DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  max: 3
})

await pool.query(`CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value JSONB NOT NULL)`)
await pool.query(`CREATE TABLE IF NOT EXISTS records (collection TEXT NOT NULL, seq INTEGER NOT NULL, data JSONB NOT NULL, PRIMARY KEY (collection, seq))`)

// Read everything from the currently-active local backend
const useMysql = Boolean(process.env.MYSQL_HOST && process.env.MYSQL_DATABASE) && !process.env.SQLITE_ONLY
let settingsRows = []
let recordRows = []

if (useMysql) {
  const conn = await mysql.createConnection({
    host: process.env.MYSQL_HOST || '127.0.0.1',
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || '',
    database: process.env.MYSQL_DATABASE || 'heavenlife'
  })
  const [s] = await conn.query('SELECT name AS `key`, value FROM settings')
  const [r] = await conn.query('SELECT collection, seq, data FROM records ORDER BY collection, seq')
  settingsRows = s
  recordRows = r
  await conn.end()
  console.log(`Read ${settingsRows.length} settings, ${recordRows.length} records from MySQL`)
} else {
  const dbPath = path.join(__dirname, 'data', 'heavenlife.db')
  if (!fs.existsSync(dbPath)) {
    console.error('No MySQL config and no SQLite file found.')
    process.exit(1)
  }
  const db = new DatabaseSync(dbPath)
  settingsRows = db.prepare('SELECT key, value FROM settings').all()
  recordRows = db.prepare('SELECT collection, seq, data FROM records ORDER BY collection, seq').all()
  db.close()
  console.log(`Read ${settingsRows.length} settings, ${recordRows.length} records from SQLite`)
}

const client = await pool.connect()
try {
  await client.query('BEGIN')
  await client.query('DELETE FROM settings')
  await client.query('DELETE FROM records')

  for (const row of settingsRows) {
    const value = typeof row.value === 'string' ? row.value : JSON.stringify(row.value)
    await client.query('INSERT INTO settings (key, value) VALUES ($1, $2::jsonb) ON CONFLICT (key) DO UPDATE SET value = excluded.value', [row.key, value])
  }

  for (const row of recordRows) {
    const data = typeof row.data === 'string' ? row.data : JSON.stringify(row.data)
    await client.query(
      'INSERT INTO records (collection, seq, data) VALUES ($1, $2, $3::jsonb) ON CONFLICT (collection, seq) DO UPDATE SET data = excluded.data',
      [row.collection, row.seq, data]
    )
  }

  await client.query('COMMIT')
  console.log(`Migrated ${settingsRows.length} settings, ${recordRows.length} records -> PostgreSQL`)
} catch (error) {
  await client.query('ROLLBACK')
  console.error('Migration failed:', error)
  process.exitCode = 1
} finally {
  client.release()
  await pool.end()
}
