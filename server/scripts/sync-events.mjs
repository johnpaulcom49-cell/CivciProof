import { syncEventsOnce } from '../src/services/blockchainSync.service.js'
import { disconnectDatabase } from '../src/config/database.js'

try {
  const result = await syncEventsOnce()
  console.log('[sync]', result)
} catch (error) {
  console.error('[sync] failed:', error.message)
  process.exitCode = 1
} finally {
  await disconnectDatabase()
}
