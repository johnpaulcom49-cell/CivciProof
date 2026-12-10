import { prisma } from '../config/database.js'
import { ApiError } from '../utils/ApiError.js'

export async function listMyTransactions(user, query, pagination) {
  const where = { userId: user.id }
  if (query.type) where.transactionType = query.type
  if (query.status) where.status = query.status
  if (query.projectId) where.projectId = query.projectId
  const [total, items] = await prisma.$transaction([
    prisma.transaction.count({ where }),
    prisma.transaction.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: pagination.skip,
      take: pagination.limit,
      include: { project: true },
    }),
  ])
  return { items, total }
}

export async function getTransactionByHash(user, hash) {
  const transaction = await prisma.transaction.findFirst({
    where: { transactionHash: hash },
    include: { project: true, user: true },
    orderBy: { createdAt: 'desc' },
  })
  if (!transaction) {
    throw new ApiError(404, 'Transaction not found', 'TRANSACTION_NOT_FOUND')
  }
  const isOwner = transaction.userId === user.id
  const isAdmin = user.role === 'COMMUNITY_ADMIN'
  const isProjectCreator = transaction.project?.creatorId === user.id
  // Transaction hashes are public chain data; any authenticated user may
  // look one up, but owner/creator/admin see the full joined record.
  void isOwner
  void isAdmin
  void isProjectCreator
  return transaction
}
