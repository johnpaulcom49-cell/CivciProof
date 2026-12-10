import { randomBytes } from 'node:crypto'
import { verifyMessage } from 'viem'
import { prisma } from '../config/database.js'
import { ApiError } from '../utils/ApiError.js'

const NONCE_TTL_MS = 10 * 60 * 1000

export function normalizeWallet(address) {
  return String(address || '').toLowerCase()
}

export function buildAuthMessage(walletAddress, nonce) {
  return [
    'CivicProof authentication',
    `Wallet: ${walletAddress}`,
    `Nonce: ${nonce}`,
    'Sign this message to prove control of the wallet above.',
    'This request will not trigger a blockchain transaction or cost gas.',
  ].join('\n')
}

export async function createAuthNonce(walletAddress) {
  const wallet = normalizeWallet(walletAddress)
  // Invalidate any previous unused nonce for this wallet.
  await prisma.authNonce.updateMany({
    where: { walletAddress: wallet, usedAt: null },
    data: { usedAt: new Date() },
  })
  const nonce = randomBytes(32).toString('hex')
  const expiresAt = new Date(Date.now() + NONCE_TTL_MS)
  await prisma.authNonce.create({
    data: { walletAddress: wallet, nonce, expiresAt },
  })
  return { nonce, message: buildAuthMessage(walletAddress, nonce), expiresAt }
}

export async function verifyWalletSignature({ walletAddress, message, signature }) {
  const wallet = normalizeWallet(walletAddress)
  const match = /Nonce:\s*([a-f0-9]{64})/i.exec(message || '')
  if (!match) {
    throw new ApiError(400, 'Authentication message is missing a nonce', 'BAD_MESSAGE')
  }
  const nonce = match[1].toLowerCase()
  const record = await prisma.authNonce.findFirst({
    where: { walletAddress: wallet, nonce },
    orderBy: { createdAt: 'desc' },
  })
  if (!record || record.usedAt || record.expiresAt < new Date()) {
    throw new ApiError(401, 'Nonce is invalid, expired or already used', 'BAD_NONCE')
  }

  const valid = await verifyMessage({
    address: walletAddress,
    message,
    signature,
  }).catch(() => false)
  if (!valid) {
    throw new ApiError(401, 'Wallet signature verification failed', 'BAD_SIGNATURE')
  }

  // Single-use: invalidate before issuing the session.
  await prisma.authNonce.update({
    where: { id: record.id },
    data: { usedAt: new Date() },
  })

  const user = await prisma.user.upsert({
    where: { walletAddress: wallet },
    create: { walletAddress: wallet },
    update: {},
  })
  return user
}
