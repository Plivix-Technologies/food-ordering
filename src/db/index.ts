import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as schema from './schema'

// Next reloads modules while developing; keep one pool.
const store = globalThis as unknown as { pool?: Pool }
store.pool ??= new Pool({ connectionString: process.env.DATABASE_URL })

export const db = drizzle(store.pool, { schema })
export * from './schema'
