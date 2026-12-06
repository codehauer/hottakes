import { env } from 'cloudflare:workers'
import { drizzle, type DrizzleD1Database } from 'drizzle-orm/d1'
import * as schema from './schema'

export type DB = DrizzleD1Database<typeof schema>

let db: DB | undefined

/**
 * Drizzle on the Cloudflare D1 binding `DB` (see wrangler.jsonc).
 * Migrations in drizzle/ are applied by wrangler (`npm run db:migrate`), not at startup.
 */
export async function getDb(): Promise<DB> {
  db ??= drizzle(env.DB, { schema })
  return db
}

export { schema }
