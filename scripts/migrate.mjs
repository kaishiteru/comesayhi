// Applies db/migrations/*.sql in order. `--reset` drops everything first.
import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'
import { loadEnv } from './env.mjs'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))

export async function migrate({ connectionString, reset = false, quiet = false }) {
  const client = new pg.Client({ connectionString })
  await client.connect()
  try {
    if (reset) {
      await client.query('drop schema public cascade; create schema public;')
    }
    await client.query(
      'create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())',
    )
    const applied = new Set(
      (await client.query('select name from schema_migrations')).rows.map((row) => row.name),
    )
    const dir = path.join(root, 'db', 'migrations')
    const files = (await readdir(dir)).filter((name) => name.endsWith('.sql')).sort()
    for (const name of files) {
      if (applied.has(name)) continue
      const sql = await readFile(path.join(dir, name), 'utf8')
      await client.query('begin')
      try {
        await client.query(sql)
        await client.query('insert into schema_migrations (name) values ($1)', [name])
        await client.query('commit')
      } catch (error) {
        await client.query('rollback')
        throw error
      }
      if (!quiet) console.log(`applied ${name}`)
    }
  } finally {
    await client.end()
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  loadEnv()
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) {
    console.error('DATABASE_URL is not set. Copy .env.example to .env.local first.')
    process.exit(1)
  }
  await migrate({ connectionString, reset: process.argv.includes('--reset') })
  console.log('database is up to date')
}
