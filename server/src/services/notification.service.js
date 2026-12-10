import { prisma } from '../config/database.js'

export async function notifyUser(userId, { title, message, type = 'INFO', relatedProjectId = null }) {
  if (!userId) return null
  return prisma.notification.create({
    data: { userId, title, message, type, relatedProjectId },
  })
}

export async function notifyUsers(userIds, payload) {
  const unique = [...new Set(userIds.filter(Boolean))]
  if (!unique.length) return { count: 0 }
  return prisma.notification.createMany({
    data: unique.map((userId) => ({ userId, ...payload })),
  })
}

/** Find a registered user by wallet address (case-insensitive storage). */
export async function findUserByWallet(walletAddress) {
  if (!walletAddress) return null
  return prisma.user.findUnique({
    where: { walletAddress: walletAddress.toLowerCase() },
  })
}
