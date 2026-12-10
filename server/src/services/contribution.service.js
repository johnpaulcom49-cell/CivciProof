import { prisma } from '../config/database.js'
import { config } from '../config/environment.js'
import { ApiError } from '../utils/ApiError.js'
import {
  notifyUser,
  findUserByWallet,
} from './notification.service.js'
import { verifyContributionTransaction } from './blockchain.service.js'

/**
 * Record a contribution ONLY after independent on-chain verification:
 * receipt success, escrow target, and a ContributionReceived event for the
 * project — amounts and contributor come from the chain, never the client.
 * Duplicate transaction hashes are rejected before any chain call.
 */
export async function verifyAndRecordContribution(user, transactionHash) {
  const existing = await prisma.contribution.findUnique({
    where: { transactionHash },
  })
  if (existing) {
    throw new ApiError(
      409,
      'This transaction has already been recorded',
      'DUPLICATE_TRANSACTION',
    )
  }

  const verified = await verifyContributionTransaction(transactionHash)

  if (verified.contributor.toLowerCase() !== user.walletAddress.toLowerCase()) {
    throw new ApiError(
      403,
      'The contributor in this transaction does not match your wallet',
      'CONTRIBUTOR_MISMATCH',
    )
  }

  const project = await prisma.project.findUnique({
    where: { contractProjectId: verified.contractProjectId },
  })
  if (!project) {
    throw new ApiError(
      404,
      `No saved project found for contract project #${verified.contractProjectId}`,
      'PROJECT_NOT_FOUND',
    )
  }
  if (project.contractAddress && config.chain.escrowAddress &&
      project.contractAddress.toLowerCase() !== config.chain.escrowAddress.toLowerCase()) {
    throw new ApiError(422, 'Project contract address mismatch', 'PROJECT_MISMATCH')
  }

  const contribution = await prisma.$transaction(async (tx) => {
    const created = await tx.contribution.create({
      data: {
        projectId: project.id,
        contributorId: user.id,
        amount: verified.amountBaseUnits,
        tokenAddress: config.chain.tusd8Address.toLowerCase(),
        transactionHash,
        blockNumber: verified.blockNumber,
        status: 'CONFIRMED',
      },
    })

    await tx.project.update({
      where: { id: project.id },
      data: { amountRaised: { increment: verified.amountBaseUnits } },
    })

    await tx.transaction.create({
      data: {
        userId: user.id,
        projectId: project.id,
        transactionHash,
        transactionType: 'CONTRIBUTION',
        amount: verified.amountBaseUnits,
        tokenAddress: config.chain.tusd8Address.toLowerCase(),
        blockNumber: verified.blockNumber,
        status: 'CONFIRMED',
      },
    })

    await tx.projectActivity.create({
      data: {
        projectId: project.id,
        userId: user.id,
        activityType: 'CONTRIBUTION_CONFIRMED',
        description: `Contribution of ${verified.amountBaseUnits} base units confirmed`,
        metadata: { transactionHash, blockNumber: verified.blockNumber.toString() },
      },
    })

    return created
  })

  await notifyUser(user.id, {
    title: 'Contribution confirmed',
    message: `Your contribution to "${project.title}" was verified on-chain.`,
    type: 'CONTRIBUTION_CONFIRMED',
    relatedProjectId: project.id,
  })
  await notifyUser(project.creatorId, {
    title: 'New contribution',
    message: `A verified tUSD8 contribution was made to "${project.title}".`,
    type: 'CONTRIBUTION_RECEIVED',
    relatedProjectId: project.id,
  })

  return contribution
}

export async function listMyContributions(userId, pagination) {
  const [total, items] = await prisma.$transaction([
    prisma.contribution.count({ where: { contributorId: userId } }),
    prisma.contribution.findMany({
      where: { contributorId: userId },
      orderBy: { createdAt: 'desc' },
      skip: pagination.skip,
      take: pagination.limit,
      include: { project: true },
    }),
  ])
  return { items, total }
}

export async function listProjectContributions(projectId, pagination) {
  const [total, items] = await prisma.$transaction([
    prisma.contribution.count({ where: { projectId } }),
    prisma.contribution.findMany({
      where: { projectId },
      orderBy: { createdAt: 'desc' },
      skip: pagination.skip,
      take: pagination.limit,
      include: { contributor: true },
    }),
  ])
  return { items, total }
}

export { findUserByWallet }
