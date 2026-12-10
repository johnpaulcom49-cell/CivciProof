import { prisma } from '../config/database.js'
import { ApiError } from '../utils/ApiError.js'
import { notifyUser, findUserByWallet } from './notification.service.js'
import { getProjectByIdOrSlug } from './project.service.js'
import { verifyDisputeRaisedTransaction, verifyDisputeResolvedTransaction } from './blockchain.service.js'

async function assertStakeholder(user, project) {
  const wallet = user.walletAddress.toLowerCase()
  if (project.creatorId === user.id) return true
  if (project.contractorWallet.toLowerCase() === wallet) return true
  if (project.disputeResolverWallet?.toLowerCase() === wallet) return true
  const [verifier, contribution] = await prisma.$transaction([
    prisma.verifier.findUnique({
      where: { projectId_walletAddress: { projectId: project.id, walletAddress: wallet } },
    }),
    prisma.contribution.findFirst({
      where: { projectId: project.id, contributorId: user.id, status: 'CONFIRMED' },
    }),
  ])
  if (verifier?.isAuthorized || contribution) return true
  throw new ApiError(
    403,
    'Only project stakeholders (creator, contractor, verifiers, contributors) can raise a dispute',
    'NOT_STAKEHOLDER',
  )
}

export async function createDispute(user, projectIdOrSlug, data) {
  const project = await getProjectByIdOrSlug(projectIdOrSlug)
  await assertStakeholder(user, project)
  if (project.status !== 'CHALLENGE_PERIOD') {
    throw new ApiError(
      409,
      'Disputes can only be raised during the challenge period',
      'INVALID_STATE',
    )
  }

  let verified = null
  if (data.transactionHash) {
    verified = await verifyDisputeRaisedTransaction(data.transactionHash)
    if (verified.raisedBy.toLowerCase() !== user.walletAddress.toLowerCase()) {
      throw new ApiError(403, 'The dispute transaction does not match your wallet', 'RAISER_MISMATCH')
    }
    if (project.contractProjectId && verified.contractProjectId !== project.contractProjectId) {
      throw new ApiError(422, 'Dispute transaction is for a different project', 'PROJECT_MISMATCH')
    }
  }

  const dispute = await prisma.$transaction(async (tx) => {
    const created = await tx.dispute.create({
      data: {
        projectId: project.id,
        raisedById: user.id,
        reason: verified?.reason || data.reason,
        evidenceUrl: data.evidenceUrl ?? null,
        transactionHash: data.transactionHash ?? null,
        status: 'OPEN',
      },
    })
    await tx.project.update({
      where: { id: project.id },
      data: { status: 'DISPUTED' },
    })
    await tx.projectActivity.create({
      data: {
        projectId: project.id,
        userId: user.id,
        activityType: 'DISPUTE_RAISED',
        description: (verified?.reason || data.reason).slice(0, 500),
        metadata: { disputeId: created.id, transactionHash: data.transactionHash ?? null },
      },
    })
    return created
  })

  const resolver = project.disputeResolverWallet
    ? await findUserByWallet(project.disputeResolverWallet)
    : null
  if (resolver) {
    await notifyUser(resolver.id, {
      title: 'New dispute raised',
      message: `A dispute needs your resolution on "${project.title}".`,
      type: 'DISPUTE_RAISED',
      relatedProjectId: project.id,
    })
  }
  await notifyUser(project.creatorId, {
    title: 'Dispute raised',
    message: `Payment release is paused for "${project.title}" pending resolution.`,
    type: 'DISPUTE_RAISED',
    relatedProjectId: project.id,
  })
  return dispute
}

function disputeFilterForUser(user) {
  return {
    OR: [
      { raisedById: user.id },
      { resolver: { walletAddress: user.walletAddress.toLowerCase() } },
      { project: { disputeResolverWallet: user.walletAddress.toLowerCase() } },
    ],
  }
}

export async function listDisputes(user, pagination) {
  const where = user
    ? {
        OR: [
          disputeFilterForUser(user).OR,
          { project: { creatorId: user.id } },
          user.role === 'COMMUNITY_ADMIN' ? { id: { not: '' } } : { id: '__none__' },
        ],
      }
    : { id: '__none__' }
  const [total, items] = await prisma.$transaction([
    prisma.dispute.count({ where }),
    prisma.dispute.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: pagination.skip,
      take: pagination.limit,
      include: { project: true, raisedBy: true, resolver: true },
    }),
  ])
  return { items, total }
}

export async function getDispute(user, id) {
  const dispute = await prisma.dispute.findUnique({
    where: { id },
    include: { project: true, raisedBy: true, resolver: true },
  })
  if (!dispute) throw new ApiError(404, 'Dispute not found', 'DISPUTE_NOT_FOUND')
  const allowed =
    user.role === 'COMMUNITY_ADMIN' ||
    dispute.raisedById === user.id ||
    dispute.resolverId === user.id ||
    dispute.project.creatorId === user.id ||
    dispute.project.disputeResolverWallet?.toLowerCase() ===
      user.walletAddress.toLowerCase()
  if (!allowed) {
    throw new ApiError(403, 'You do not have access to this dispute', 'FORBIDDEN')
  }
  return dispute
}

export async function listMyDisputes(user, pagination) {
  const where = disputeFilterForUser(user)
  const [total, items] = await prisma.$transaction([
    prisma.dispute.count({ where }),
    prisma.dispute.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: pagination.skip,
      take: pagination.limit,
      include: { project: true },
    }),
  ])
  return { items, total }
}

/**
 * Record a resolver decision. The database never moves escrow funds: the
 * project status is mirrored (COMPLETED/REFUNDABLE) ONLY when a verified
 * on-chain DisputeResolved transaction is supplied.
 */
export async function resolveDispute(user, id, data) {
  const dispute = await prisma.dispute.findUnique({
    where: { id },
    include: { project: true },
  })
  if (!dispute) throw new ApiError(404, 'Dispute not found', 'DISPUTE_NOT_FOUND')

  const wallet = user.walletAddress.toLowerCase()
  const isAssignedResolver =
    dispute.project.disputeResolverWallet?.toLowerCase() === wallet
  const isResolverRole = user.role === 'DISPUTE_RESOLVER'
  if (!isAssignedResolver && !isResolverRole) {
    throw new ApiError(
      403,
      'Only the assigned dispute resolver for this project can resolve it',
      'NOT_RESOLVER',
    )
  }
  if (dispute.status === 'RESOLVED') {
    throw new ApiError(409, 'This dispute is already resolved', 'ALREADY_RESOLVED')
  }

  let verified = null
  if (data.transactionHash) {
    verified = await verifyDisputeResolvedTransaction(data.transactionHash)
    if (verified.resolver.toLowerCase() !== wallet) {
      throw new ApiError(403, 'The resolution transaction does not match your wallet', 'RESOLVER_MISMATCH')
    }
  }

  const updated = await prisma.$transaction(async (tx) => {
    const next = await tx.dispute.update({
      where: { id: dispute.id },
      data: {
        status: 'RESOLVED',
        resolution: verified?.resolutionURI || data.resolution,
        resolverId: user.id,
        transactionHash: data.transactionHash ?? dispute.transactionHash,
        resolvedAt: new Date(),
      },
    })
    if (verified) {
      await tx.project.update({
        where: { id: dispute.projectId },
        data: { status: verified.releaseFunds ? 'COMPLETED' : 'REFUNDABLE' },
      })
    }
    await tx.projectActivity.create({
      data: {
        projectId: dispute.projectId,
        userId: user.id,
        activityType: 'DISPUTE_RESOLVED',
        description: (verified?.resolutionURI || data.resolution).slice(0, 500),
        metadata: {
          disputeId: dispute.id,
          chainVerified: Boolean(verified),
          releaseFunds: verified?.releaseFunds ?? data.releaseFunds ?? null,
        },
      },
    })
    return next
  })

  await notifyUser(dispute.raisedById, {
    title: 'Dispute resolved',
    message: `The dispute on "${dispute.project.title}" has been resolved.`,
    type: 'DISPUTE_RESOLVED',
    relatedProjectId: dispute.projectId,
  })
  return updated
}
