/**
 * Start a local PostgreSQL instance for development using embedded-postgres
 * (real PostgreSQL binaries in user space — no system install required).
 *
 * Usage: npm run db:dev:start
 * DATABASE_URL expected by the app: see server/.env.example (port 5433).
 * Data persists in server/.local-db/ across restarts.
 */
import EmbeddedPostgres from 'embedded-postgres'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const databaseDir = path.join(root, '.local-db')

const pg = new EmbeddedPostgres({
  databaseDir,
  user: 'civicproof',
  password: 'civicproof_dev',
  port: 5433,
  persistent: true,
})

try {
  await pg.initialise()
} catch {
  // Already initialised from a previous run.
}
await pg.start()
try {
  await pg.createDatabase('civicproof')
} catch {
  // Database already exists.
}
console.log('PostgreSQL ready at postgresql://civicproof:***@localhost:5433/civicproof')
console.log('Run migrations with: npm run db:migrate')
process.on('SIGINT', async () => {
  await pg.stop()
  process.exit(0)
})
process.on('SIGTERM', async () => {
  await pg.stop()
  process.exit(0)
})
// Keep the process alive.
setInterval(() => {}, 1 << 30)
