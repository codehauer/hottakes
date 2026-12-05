import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { createClient } from '@libsql/client'
import { drizzle, type LibSQLDatabase } from 'drizzle-orm/libsql'
import { migrate } from 'drizzle-orm/libsql/migrator'
import * as schema from './schema'

export type DB = LibSQLDatabase<typeof schema>

const DB_PATH = resolve(process.env.DATABASE_PATH ?? 'data/hottakes.db')
const MIGRATIONS = resolve(process.env.MIGRATIONS_PATH ?? 'drizzle')

let ready: Promise<DB> | undefined

/** Lazily opens the SQLite database and applies pending Drizzle migrations once. */
export function getDb(): Promise<DB> {
  ready ??= (async () => {
    mkdirSync(dirname(DB_PATH), { recursive: true })
    const client = createClient({ url: `file:${DB_PATH}` })
    // libsql enables foreign keys by default; WAL keeps the dashboard readable while guests write.
    await client.execute('PRAGMA journal_mode = WAL')
    const db = drizzle(client, { schema })
    await migrate(db, { migrationsFolder: MIGRATIONS })
    return db
  })().catch((e) => {
    ready = undefined
    throw e
  })
  return ready
}

export { schema }
