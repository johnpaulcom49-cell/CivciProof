import { createApp } from './app.js'
import { config } from './config/environment.js'
import { disconnectDatabase } from './config/database.js'
import { startEventSyncLoop, stopEventSyncLoop } from './services/blockchainSync.service.js'

const app = createApp()
const server = app.listen(config.port, () => {
  console.log(`CivicProof API listening on http://localhost:${config.port} (${config.nodeEnv})`)
  startEventSyncLoop()
})

async function shutdown(signal) {
  console.log(`\n${signal} received, shutting down…`)
  stopEventSyncLoop()
  server.close(async () => {
    await disconnectDatabase()
    process.exit(0)
  })
  setTimeout(() => process.exit(1), 10000).unref()
}

process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('SIGINT', () => shutdown('SIGINT'))
