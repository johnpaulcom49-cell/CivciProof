import { execFileSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const serverRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

let embedded = null
let databaseDir = null

/**
 * Ensure a real PostgreSQL is available for tests.
 * - Uses TEST_DATABASE_URL / DATABASE_URL if already pointing at a server.
 * - Otherwise boots embedded-postgres (real PG binaries) on a scratch port.
 * Must be called BEFORE importing the app (env is read at import time).
 */
export async function ensureTestDatabase() {
  const external = process.env.TEST_DATABASE_URL
  if (external) {
    process.env.DATABASE_URL = external
    return { url: external, stop: async () => {} }
  }

  const EmbeddedPostgres = (await import('embedded-postgres')).default
  const port = 55433
  databaseDir = mkdtempSync(path.join(tmpdir(), 'civicproof-test-pg-'))
  embedded = new EmbeddedPostgres({
    databaseDir,
    user: 'civicproof',
    password: 'civicproof_test',
    port,
    persistent: true,
  })
  try {
    await embedded.initialise()
  } catch {
    // Already initialised (reused dir).
  }
  await embedded.start()
  try {
    await embedded.createDatabase('civicproof_test')
  } catch {
    // Exists.
  }
  const url = `postgresql://civicproof:civicproof_test@localhost:${port}/civicproof_test?schema=public`
  process.env.DATABASE_URL = url
  return {
    url,
    stop: async () => {
      await embedded?.stop().catch(() => {})
    },
  }
}

export function runMigrations() {
  execFileSync('npx', ['prisma', 'migrate', 'deploy'], {
    cwd: serverRoot,
    env: { ...process.env },
    stdio: 'pipe',
  })
}

export function setupTestEnv() {
  process.env.NODE_ENV = 'test'
  process.env.SESSION_SECRET = 'test-session-secret-do-not-use-in-production'
  // Contract intentionally unconfigured: chain-verification paths must
  // refuse honestly (503) instead of faking confirmations.
  delete process.env.CIVICPROOF_CONTRACT_ADDRESS
  delete process.env.CLOUDINARY_CLOUD_NAME
  delete process.env.CLOUDINARY_API_KEY
  delete process.env.CLOUDINARY_API_SECRET
}
