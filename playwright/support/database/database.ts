import 'dotenv/config'
import pg from 'pg'
import { Kysely, PostgresDialect } from 'kysely'
import { Database } from './schema'

const connectionString =
  process.env.DATABASE_URL_TEST ?? process.env.DATABASE_URL

const isSupabasePooler = connectionString?.includes('pooler.supabase.com')

const dialect = new PostgresDialect({
  pool: new pg.Pool({
    connectionString,
    max: 10,
    ...(isSupabasePooler ? { ssl: { rejectUnauthorized: false } } : {}),
  }),
})

export const db = new Kysely<Database>({
  dialect,
})