import { Pool, type PoolClient, type QueryResultRow } from 'pg'

// One pool per process. Stored on globalThis so dev hot reloads reuse it.
const globalForDb = globalThis as unknown as { __comeSayHiPool?: Pool }

export function getPool(): Pool {
  if (!globalForDb.__comeSayHiPool) {
    const connectionString = process.env.DATABASE_URL
    if (!connectionString) {
      throw new Error('DATABASE_URL is not set. Copy .env.example to .env.local.')
    }
    globalForDb.__comeSayHiPool = new Pool({ connectionString, max: 5 })
  }
  return globalForDb.__comeSayHiPool
}

export async function closePool(): Promise<void> {
  await globalForDb.__comeSayHiPool?.end()
  globalForDb.__comeSayHiPool = undefined
}

type Queryable = Pick<PoolClient, 'query'>

export async function query<T extends QueryResultRow>(
  text: string,
  params: unknown[] = [],
  client: Queryable = getPool(),
): Promise<T[]> {
  const result = await client.query<T>(text, params)
  return result.rows
}

export async function queryOne<T extends QueryResultRow>(
  text: string,
  params: unknown[] = [],
  client: Queryable = getPool(),
): Promise<T | null> {
  const rows = await query<T>(text, params, client)
  return rows[0] ?? null
}

export async function transaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await getPool().connect()
  try {
    await client.query('begin')
    const result = await fn(client)
    await client.query('commit')
    return result
  } catch (error) {
    await client.query('rollback')
    throw error
  } finally {
    client.release()
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Postgres rejects malformed uuids with an error; check before querying. */
export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID.test(value)
}
