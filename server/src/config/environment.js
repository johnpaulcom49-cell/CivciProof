import 'dotenv/config'

function required(name, fallback) {
  const value = process.env[name] ?? fallback
  if (value === undefined || value === '') {
    throw new Error(`Missing required environment variable: ${name}`)
  }
  return value
}

export const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT || 4000),
  databaseUrl: required(
    'DATABASE_URL',
    'postgresql://civicproof:civicproof_dev@localhost:5433/civicproof?schema=public',
  ),
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  // Comma-separated extra allowed origins (deployed frontend URLs).
  extraOrigins: (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean),
  sessionSecret: required(
    'SESSION_SECRET',
    'dev-only-insecure-secret-change-me-in-production',
  ),
  sessionExpiresDays: Number(process.env.SESSION_EXPIRES_DAYS || 7),
  cookieSameSite:
    process.env.SESSION_COOKIE_SAMESITE ||
    (process.env.NODE_ENV === 'production' ? 'none' : 'lax'),
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
  chain: {
    rpcUrl: process.env.QDAY_RPC_URL || 'https://rpc-test.qday.info',
    chainId: Number(process.env.QDAY_CHAIN_ID || 44005),
    escrowAddress: process.env.CIVICPROOF_CONTRACT_ADDRESS || '',
    tusd8Address:
      process.env.TUSD8_CONTRACT_ADDRESS ||
      '0x456569838f1d43009A91ebA4263147Afd7233483',
    tusd8Decimals: 6,
  },
  sync: {
    fromBlock: BigInt(process.env.SYNC_FROM_BLOCK || 0),
    batchBlocks: Number(process.env.SYNC_BATCH_BLOCKS || 500),
    intervalMs: Number(process.env.SYNC_INTERVAL_MS || 30000),
  },
}

export function isCloudinaryConfigured() {
  return Boolean(
    config.cloudinary.cloudName &&
      config.cloudinary.apiKey &&
      config.cloudinary.apiSecret,
  )
}

export function isContractConfigured() {
  return /^0x[0-9a-fA-F]{40}$/.test(config.chain.escrowAddress)
}
