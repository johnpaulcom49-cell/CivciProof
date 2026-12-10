import { prisma } from '../config/database.js'
import { ApiError } from '../utils/ApiError.js'

export function serializeUser(user) {
  if (!user) return null
  return {
    id: user.id,
    walletAddress: user.walletAddress,
    username: user.username,
    fullName: user.fullName,
    email: user.email,
    avatar: user.avatar,
    bio: user.bio,
    location: user.location,
    role: user.role,
    isVerified: user.isVerified,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  }
}

export async function getUserByWallet(walletAddress) {
  const user = await prisma.user.findUnique({
    where: { walletAddress: walletAddress.toLowerCase() },
  })
  if (!user) throw new ApiError(404, 'User not found', 'USER_NOT_FOUND')
  return user
}

export async function updateProfile(user, data) {
  const patch = { ...data }
  if (patch.email === '') patch.email = null
  if (patch.avatar === '') patch.avatar = null
  return prisma.user.update({ where: { id: user.id }, data: patch })
}

export async function getMyActivity(userId, pagination) {
  const [total, items] = await prisma.$transaction([
    prisma.projectActivity.count({ where: { userId } }),
    prisma.projectActivity.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      skip: pagination.skip,
      take: pagination.limit,
      include: { project: true },
    }),
  ])
  return { items, total }
}

export async function dashboardOverview(user) {
  const wallet = user.walletAddress.toLowerCase()
  const [
    projectsCreated,
    myContributionsAgg,
    receivedAgg,
    awaitingVerification,
    completed,
    pendingDisputes,
    recentTransactions,
    recentNotifications,
  ] = await prisma.$transaction([
    prisma.project.count({ where: { creatorId: user.id } }),
    prisma.contribution.aggregate({
      where: { contributorId: user.id, status: 'CONFIRMED' },
      _sum: { amount: true },
      _count: { _all: true },
    }),
    prisma.contribution.aggregate({
      where: { project: { creatorId: user.id }, status: 'CONFIRMED' },
      _sum: { amount: true },
      _count: { _all: true },
    }),
    prisma.project.count({
      where: {
        status: 'UNDER_VERIFICATION',
        OR: [
          { creatorId: user.id },
          { verifiers: { some: { walletAddress: wallet, isAuthorized: true } } },
        ],
      },
    }),
    prisma.project.count({
      where: { creatorId: user.id, status: 'COMPLETED' },
    }),
    prisma.dispute.count({
      where: {
        status: { in: ['OPEN', 'UNDER_REVIEW'] },
        OR: [
          { raisedById: user.id },
          { project: { creatorId: user.id } },
          { project: { disputeResolverWallet: wallet } },
        ],
      },
    }),
    prisma.transaction.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 10,
      include: { project: true },
    }),
    prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 10,
    }),
  ])

  return {
    totalProjectsCreated: projectsCreated,
    totalContributionsMade: myContributionsAgg._count._all,
    totalContributedBaseUnits: myContributionsAgg._sum.amount?.toString() ?? '0',
    totalContributionsReceived: receivedAgg._count._all,
    totalReceivedBaseUnits: receivedAgg._sum.amount?.toString() ?? '0',
    projectsAwaitingVerification: awaitingVerification,
    completedProjects: completed,
    pendingDisputes,
    recentTransactions,
    recentNotifications,
  }
}
