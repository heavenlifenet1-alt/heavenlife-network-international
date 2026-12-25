import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import pg from 'pg'
import mysql from 'mysql2/promise'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const DATA_DIR = path.join(__dirname, 'data')
// On Vercel the bundle dir is read-only — use the writable /tmp if SQLite fallback is ever hit
const SQLITE_PATH = process.env.VERCEL ? '/tmp/heavenlife.db' : path.join(DATA_DIR, 'heavenlife.db')

try {
  fs.mkdirSync(DATA_DIR, { recursive: true })
} catch {
  // Read-only filesystem (e.g. Vercel) - directory may not be creatable
}

// Backend selection:
//   DATABASE_URL / SUPABASE_DB_URL  -> PostgreSQL (Supabase)
//   MYSQL_URL or MYSQL_HOST etc.   -> MySQL
//   otherwise                      -> local SQLite file
const DATABASE_URL = process.env.DATABASE_URL || process.env.SUPABASE_DB_URL || null
const USE_POSTGRES = Boolean(DATABASE_URL)

const MYSQL_URL = process.env.MYSQL_URL || null
const USE_MYSQL = !USE_POSTGRES && Boolean(
  MYSQL_URL ||
  (process.env.MYSQL_HOST && process.env.MYSQL_DATABASE)
)

const BACKEND = USE_POSTGRES ? 'PostgreSQL' : USE_MYSQL ? 'MySQL' : 'SQLite (local)'
console.log(`Database backend: ${BACKEND}`)

// ---------- Postgres backend ----------

let pool = null

const getPool = async () => {
  if (!pool) {
    pool = new pg.Pool({
      connectionString: DATABASE_URL,
      // Supabase requires SSL; set PGSSL=disable for local non-SSL Postgres
      ssl: process.env.PGSSL === 'disable' ? false : { rejectUnauthorized: false },
      max: 5
    })
    await pool.query(`
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value JSONB NOT NULL
      )
    `)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS records (
        collection TEXT NOT NULL,
        seq INTEGER NOT NULL,
        data JSONB NOT NULL,
        PRIMARY KEY (collection, seq)
      )
    `)
  }
  return pool
}

// ---------- MySQL backend ----------

let mysqlPool = null

const getMysql = async () => {
  if (!mysqlPool) {
    const config = MYSQL_URL
      ? { uri: MYSQL_URL, waitForConnections: true, connectionLimit: 5 }
      : {
          host: process.env.MYSQL_HOST || '127.0.0.1',
          port: Number(process.env.MYSQL_PORT || 3306),
          user: process.env.MYSQL_USER || 'root',
          password: process.env.MYSQL_PASSWORD || '',
          database: process.env.MYSQL_DATABASE || 'heavenlife',
          waitForConnections: true,
          connectionLimit: 5
        }

    // Ensure the target database exists before pooling against it
    if (!MYSQL_URL) {
      const bootstrap = await mysql.createConnection({
        host: config.host,
        port: config.port,
        user: config.user,
        password: config.password
      })
      await bootstrap.query(`CREATE DATABASE IF NOT EXISTS \`${config.database}\` CHARACTER SET utf8mb4`)
      await bootstrap.end()
    }

    mysqlPool = mysql.createPool(config)
    await mysqlPool.query(`
      CREATE TABLE IF NOT EXISTS settings (
        name VARCHAR(191) PRIMARY KEY,
        value JSON NOT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `)
    await mysqlPool.query(`
      CREATE TABLE IF NOT EXISTS records (
        collection VARCHAR(191) NOT NULL,
        seq INT NOT NULL,
        data JSON NOT NULL,
        PRIMARY KEY (collection, seq)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `)
  }
  return mysqlPool
}

// ---------- SQLite fallback backend ----------

let sqliteDb = null

const getSqlite = async () => {
  if (!sqliteDb) {
    const { DatabaseSync } = await import('node:sqlite')
    sqliteDb = new DatabaseSync(SQLITE_PATH)
    sqliteDb.exec(`
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS records (
        collection TEXT NOT NULL,
        seq INTEGER NOT NULL,
        data TEXT NOT NULL,
        PRIMARY KEY (collection, seq)
      );
    `)
  }
  return sqliteDb
}

const USE_REMOTE = USE_POSTGRES || USE_MYSQL

// ---------- Serialized write queue ----------
// All writes go through one promise chain so collection rewrites can't interleave.

let writeQueue = Promise.resolve()

const enqueue = (fn) => {
  const p = writeQueue.then(async () => {
    try {
      await fn()
    } catch (error) {
      console.error('Database write failed:', error)
    }
  })
  writeQueue = p
  return p // never rejects
}

// ---------- Settings (single JSON documents) ----------

export const loadSetting = async (key) => {
  try {
    if (USE_POSTGRES) {
      const p = await getPool()
      const result = await p.query('SELECT value FROM settings WHERE key = $1', [key])
      return result.rows[0] ? result.rows[0].value : null
    }
    if (USE_MYSQL) {
      const p = await getMysql()
      const [rows] = await p.query('SELECT value FROM settings WHERE name = ?', [key])
      if (!rows.length) return null
      const value = rows[0].value
      return typeof value === 'string' ? JSON.parse(value) : value
    }
    const db = await getSqlite()
    const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key)
    return row ? JSON.parse(row.value) : null
  } catch (error) {
    console.error(`Error loading setting "${key}":`, error)
    return null
  }
}

export const saveSetting = (key, value) =>
  enqueue(async () => {
    if (USE_POSTGRES) {
      const p = await getPool()
      await p.query(
        'INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = excluded.value',
        [key, JSON.stringify(value)]
      )
    } else if (USE_MYSQL) {
      const p = await getMysql()
      await p.query(
        'INSERT INTO settings (name, value) VALUES (?, ?) ON DUPLICATE KEY UPDATE value = VALUES(value)',
        [key, JSON.stringify(value)]
      )
    } else {
      const db = await getSqlite()
      db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value')
        .run(key, JSON.stringify(value))
    }
  })

// ---------- Collections (arrays of records) ----------

export const loadCollection = async (name) => {
  try {
    if (USE_POSTGRES) {
      const p = await getPool()
      const result = await p.query('SELECT data FROM records WHERE collection = $1 ORDER BY seq', [name])
      return result.rows.map((row) => row.data)
    }
    if (USE_MYSQL) {
      const p = await getMysql()
      const [rows] = await p.query('SELECT data FROM records WHERE collection = ? ORDER BY seq', [name])
      return rows.map((row) => (typeof row.data === 'string' ? JSON.parse(row.data) : row.data))
    }
    const db = await getSqlite()
    const rows = db.prepare('SELECT data FROM records WHERE collection = ? ORDER BY seq').all(name)
    return rows.map((row) => JSON.parse(row.data))
  } catch (error) {
    console.error(`Error loading collection "${name}":`, error)
    return []
  }
}

export const saveCollection = (name, items) => {
  // Snapshot now so later mutations can't affect the queued write
  const payload = (Array.isArray(items) ? items : []).map((item) => JSON.stringify(item))
  return enqueue(async () => {
    if (USE_POSTGRES) {
      const p = await getPool()
      const client = await p.connect()
      try {
        await client.query('BEGIN')
        await client.query('DELETE FROM records WHERE collection = $1', [name])
        for (let i = 0; i < payload.length; i++) {
          await client.query('INSERT INTO records (collection, seq, data) VALUES ($1, $2, $3)', [name, i, payload[i]])
        }
        await client.query('COMMIT')
      } catch (error) {
        await client.query('ROLLBACK')
        throw error
      } finally {
        client.release()
      }
    } else if (USE_MYSQL) {
      const p = await getMysql()
      const conn = await p.getConnection()
      try {
        await conn.beginTransaction()
        await conn.query('DELETE FROM records WHERE collection = ?', [name])
        for (let i = 0; i < payload.length; i++) {
          await conn.query('INSERT INTO records (collection, seq, data) VALUES (?, ?, ?)', [name, i, payload[i]])
        }
        await conn.commit()
      } catch (error) {
        await conn.rollback()
        throw error
      } finally {
        conn.release()
      }
    } else {
      const db = await getSqlite()
      const deleteStmt = db.prepare('DELETE FROM records WHERE collection = ?')
      const insertStmt = db.prepare('INSERT INTO records (collection, seq, data) VALUES (?, ?, ?)')
      db.exec('BEGIN')
      try {
        deleteStmt.run(name)
        payload.forEach((data, index) => insertStmt.run(name, index, data))
        db.exec('COMMIT')
      } catch (error) {
        db.exec('ROLLBACK')
        throw error
      }
    }
  })
}

// ---------- Remote (Postgres/MySQL) emptiness check + SQLite -> remote migration ----------

const remoteIsEmpty = async () => {
  if (USE_POSTGRES) {
    const p = await getPool()
    const settings = await p.query('SELECT COUNT(*)::int AS count FROM settings')
    const records = await p.query('SELECT COUNT(*)::int AS count FROM records')
    return settings.rows[0].count === 0 && records.rows[0].count === 0
  }
  if (USE_MYSQL) {
    const p = await getMysql()
    const [sRows] = await p.query('SELECT COUNT(*) AS count FROM settings')
    const [rRows] = await p.query('SELECT COUNT(*) AS count FROM records')
    return Number(sRows[0].count) === 0 && Number(rRows[0].count) === 0
  }
  return true
}

export const migrateFromSqlite = async () => {
  if (!USE_REMOTE || !fs.existsSync(SQLITE_PATH)) return

  try {
    if (!(await remoteIsEmpty())) return // remote DB already has data

    const { DatabaseSync } = await import('node:sqlite')
    const sqlite = new DatabaseSync(SQLITE_PATH)

    const settingRows = sqlite.prepare('SELECT key, value FROM settings').all()
    for (const row of settingRows) {
      await saveSetting(row.key, JSON.parse(row.value))
    }

    const collections = sqlite.prepare('SELECT DISTINCT collection FROM records').all()
    for (const { collection } of collections) {
      const rows = sqlite.prepare('SELECT data FROM records WHERE collection = ? ORDER BY seq').all(collection)
      await saveCollection(collection, rows.map((r) => JSON.parse(r.data)))
    }

    sqlite.close()
    console.log(`Migrated SQLite data -> ${BACKEND} (${settingRows.length} settings, ${collections.length} collections)`)
  } catch (error) {
    console.error('SQLite -> remote database migration failed:', error)
  }
}

// ---------- One-time migration from legacy JSON files ----------

const MIGRATIONS = [
  ['branches.json', 'collection', 'branches'],
  ['members.json', 'collection', 'members'],
  ['member-applications.json', 'collection', 'member-applications'],
  ['visit-requests.json', 'collection', 'visit-requests'],
  ['donations.json', 'collection', 'donations'],
  ['devotionals.json', 'collection', 'devotionals'],
  ['subscriptions.json', 'collection', 'subscriptions'],
  ['download-platforms.json', 'collection', 'download-platforms'],
  ['download-features.json', 'collection', 'download-features'],
  ['analytics.json', 'setting', 'analytics'],
  ['about-settings.json', 'setting', 'about-settings'],
  ['download-settings.json', 'setting', 'download-settings'],
  ['home-settings.json', 'setting', 'home-settings']
]

export const migrateLegacyJson = async () => {
  for (const [filename, kind, key] of MIGRATIONS) {
    const filePath = path.join(DATA_DIR, filename)
    if (!fs.existsSync(filePath)) continue

    const hasData = kind === 'setting'
      ? (await loadSetting(key)) !== null
      : (await loadCollection(key)).length > 0
    if (hasData) continue // already migrated

    try {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'))
      if (kind === 'setting') {
        await saveSetting(key, parsed)
      } else if (Array.isArray(parsed)) {
        await saveCollection(key, parsed)
      }
      // Rename so it isn't re-imported on the next boot
      fs.renameSync(filePath, `${filePath}.migrated`)
      console.log(`Migrated ${filename} -> database (${kind}: ${key})`)
    } catch (error) {
      console.error(`Failed to migrate ${filename}:`, error)
    }
  }
}
