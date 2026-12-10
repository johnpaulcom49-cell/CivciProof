import { prisma } from '../config/database.js'
import { config } from '../config/environment.js'
import { ApiError } from '../utils/ApiError.js'
import { notifyUser, findUserByWallet } from './notification.service.js'
import { getProjectByIdOrSlug, assertCanManageProject } from './project.service.js'
import {
  verifyVerifierVoteTransaction,
  verifyCompletionTransaction,
} from './blockchain.service.js'

export function requiredApprovalsFor(project, verifierCount) {
  const required = Math.ceil((verifierCount * project.approvalThreshold) / 10000)
  return Math.max(1, required)
}

export async function addVerifier(requestingUser, projectIdOrSlug, walletAddress) {
  const project = await getProjectByIdOrSlug(projectIdOrSlug)
  assertCanManageProject(requestingUser, project)
  const wallet = walletAddress.toLowerCase()

  if (wallet === project.contractorWallet.toLowerCase()) {
    throw new ApiError(400, 'The contractor cannot be a verifier for their own project', 'INVALID_VERIFIER')
  }
  if (wallet === project.creator?.walletAddress) {
    throw new ApiError(400, 'The creator cannot be a verifier', 'INVALID_VERIFIER')
  }
  if (project.disputeResolverWallet?.toLowerCase() === wallet) {
    throw new ApiError(400, 'The dispute resolver cannot be a verifier', 'INVALID_VERIFIER')
  }

  const user = await findUserByWallet(wallet)
  const verifier = await prisma.verifier.upsert({
    where: { projectId_walletAddress: { projectId: project.id, walletAddress: wallet } },
    create: { projectId: project.id, walletAddress: wallet, userId: user?.id ?? null },
    update: { isAuthorized: true, userId: user?.id ?? null },
  })

  await prisma.projectActivity.create({
    data: {
      projectId: project.id,
      userId: requestingUser.id,
      activityType: 'VERIFIER_ADDED',
      description: `Verifier ${wallet} was authorized`,
    },
  })
  if (user) {
    await notifyUser(user.id, {
      title: 'You were added as a verifier',
      message: `You can now verify completion evidence for "${project.title}".`,
      type: 'VERIFIER_ADDED',
      relatedProjectId: project.id,
    })
  }
  return verifier
}

export async function listVerifiers(projectIdOrSlug) {
  const project = await getProjectByIdOrSlug(projectIdOrSlug)
  return prisma.verifier.findMany({
    where: { projectId: project.id },
    include: { user: true },
    orderBy: { createdAt: 'asc' },
  })
}

export async function submitEvidence(user, projectIdOrSlug, data) {
  const project = await getProjectByIdOrSlug(projectIdOrSlug)
  if (project.contractorWallet.toLowerCase() !== user.walletAddress.toLowerCase()) {
    throw new ApiError(403, 'Only the designated contractor wallet can submit completion evidence', 'NOT_CONTRACTOR')
  }
  if (['UNDER_VERIFICATION', 'CHALLENGE_PERIOD', 'DISPUTED', 'COMPLETED', 'REFUNDABLE', 'CANCELLED', 'ARCHIVED'].includes(project.status)) {
    throw new ApiError(409, `Evidence cannot be submitted while the project is ${project.status}`, 'INVALID_STATE')
  }

  let verified = null
  if (data.transactionHash) {
    verified = await verifyCompletionTransaction(data.transactionHash)
    if (verified.contractor.toLowerCase() !== user.walletAddress.toLowerCase()) {
      throw new ApiError(403, 'The completion transaction does not match your wallet', 'CONTRACTOR_MISMATCH')
    }
    if (project.contractProjectId && verified.contractProjectId !== project.contractProjectId) {
      throw new ApiError(422, 'Completion transaction is for a different project', 'PROJECT_MISMATCH')
    }
  }

  const updated = await prisma.$transaction(async (tx) => {
    const next = await tx.project.update({
      where: { id: project.id },
      data: { status: 'UNDER_VERIFICATION' },
    })
    await tx.projectActivity.create({
      data: {
        projectId: project.id,
        userId: user.id,
        activityType: 'COMPLETION_SUBMITTED',
        description: data.description.slice(0, 500),
        metadata: {
          description: data.description,
          evidenceHash: verified?.evidenceHash ?? data.evidenceHash ?? null,
          evidenceURI: verified?.evidenceURI ?? data.evidenceURI ?? null,
          transactionHash: data.transactionHash ?? null,
          chainVerified: Boolean(verified),
        },
      },
    })
    if (data.transactionHash) {
      await tx.transaction.upsert({
        where: {
          transactionHash_transactionType_projectId: {
            transactionHash: data.transactionHash,
            transactionType: 'OTHER',
            projectId: project.id,
          },
        },
        create: {
          userId: user.id,
          projectId: project.id,
          transactionHash: data.transactionHash,
          transactionType: 'OTHER',
          blockNumber: verified.blockNumber,
          status: 'CONFIRMED',
        },
        update: {},
      })
    }
    return next
  })

  const verifiers = await prisma.verifier.findMany({
    where: { projectId: project.id, isAuthorized: true },
    select: { userId: true },
  })
  await Promise.all(
    verifiers
      .filter((v) => v.userId)
      .map((v) =>
        notifyUser(v.userId, {
          title: 'Completion evidence submitted',
          message: `Review the evidence for "${project.title}".`,
          type: 'VERIFICATION_REQUESTED',
          relatedProjectId: project.id,
        }),
      ),
  )
  await notifyUser(project.creatorId, {
    title: 'Completion evidence submitted',
    message: `The contractor submitted evidence for "${project.title}".`,
    type: 'COMPLETION_SUBMITTED',
    relatedProjectId: project.id,
  })
  return updated
}

/**
 * Record a verifier decision. The vote transaction is verified on-chain
 * (voter, approve flag and project must all match) before anything is saved;
 * without a valid transaction the request is rejected.
 */
export async function recordVerification(user, projectIdOrSlug, data) {
  const project = await getProjectByIdOrSlug(projectIdOrSlug)
  const verifier = await prisma.verifier.findUnique({
    where: {
      projectId_walletAddress: {
        projectId: project.id,
        walletAddress: user.walletAddress.toLowerCase(),
      },
    },
  })
  if (!verifier || !verifier.isAuthorized) {
    throw new ApiError(403, 'Only authorized verifiers for this project can vote', 'NOT_VERIFIER')
  }

  const existingVote = await prisma.verification.findFirst({
    where: { projectId: project.id, verifierId: verifier.id },
  })
  if (existingVote) {
    throw new ApiError(409, 'You have already recorded a verification decision for this project', 'ALREADY_VERIFIED')
  }

  const verified = await verifyVerifierVoteTransaction(data.transactionHash)
  if (verified.verifier.toLowerCase() !== user.walletAddress.toLowerCase()) {
    throw new ApiError(403, 'The vote transaction does not match your wallet', 'VOTER_MISMATCH')
  }
  const expectedApprove = data.decision === 'APPROVED'
  if (verified.approve !== expectedApprove) {
    throw new ApiError(422, 'The on-chain vote does not match the submitted decision', 'DECISION_MISMATCH')
  }
  if (project.contractProjectId && verified.contractProjectId !== project.contractProjectId) {
    throw new ApiError(422, 'Vote transaction is for a different project', 'PROJECT_MISMATCH')
  }

  const verification = await prisma.$transaction(async (tx) => {
    const created = await tx.verification.create({
      data: {
        projectId: project.id,
        verifierId: verifier.id,
        decision: data.decision,
        reason: data.reason || verified.rationaleURI || '',
        transactionHash: data.transactionHash,
      },
    })

    await tx.transaction.create({
      data: {
        userId: user.id,
        projectId: project.id,
        transactionHash: data.transactionHash,
        transactionType: 'VERIFICATION',
        blockNumber: verified.blockNumber,
        status: 'CONFIRMED',
      },
    })

    await tx.projectActivity.create({
      data: {
        projectId: project.id,
        userId: user.id,
        activityType: data.decision === 'APPROVED' ? 'VERIFICATION_APPROVED' : 'VERIFICATION_REJECTED',
        description: (data.reason || verified.rationaleURI || '').slice(0, 500),
        metadata: { transactionHash: data.transactionHash },
      },
    })

    const verifiers = await tx.verifier.findMany({
      where: { projectId: project.id, isAuthorized: true },
      select: { id: true },
    })
    const counts = await tx.verification.groupBy({
      by: ['decision'],
      where: { projectId: project.id },
      _count: { _all: true },
    })
    const approvals = counts.find((c) => c.decision === 'APPROVED')?._count._all ?? 0
    const rejections = counts.find((c) => c.decision === 'REJECTED')?._count._all ?? 0
    const required = requiredApprovalsFor(project, verifiers.length)

    if (approvals >= required) {
      await tx.project.update({
        where: { id: project.id },
        data: { status: 'CHALLENGE_PERIOD' },
      })
    } else if (approvals + (verifiers.length - approvals - rejections) < required) {
      await tx.project.update({
        where: { id: project.id },
        data: { status: 'REFUNDABLE' },
      })
    }
    return created
  })

  const contractorUser = await findUserByWallet(project.contractorWallet)
  await notifyUser(project.creatorId, {
    title: data.decision === 'APPROVED' ? 'Verification approved' : 'Verification rejected',
    message: `A verifier ${data.decision === 'APPROVED' ? 'approved' : 'rejected'} "${project.title}".`,
    type: data.decision === 'APPROVED' ? 'VERIFICATION_APPROVED' : 'VERIFICATION_REJECTED',
    relatedProjectId: project.id,
  })
  if (contractorUser) {
    await notifyUser(contractorUser.id, {
      title: data.decision === 'APPROVED' ? 'Work approved by a verifier' : 'Work rejected by a verifier',
      message: `Verification update on "${project.title}".`,
      type: data.decision === 'APPROVED' ? 'VERIFICATION_APPROVED' : 'VERIFICATION_REJECTED',
      relatedProjectId: project.id,
    })
  }
  void config
  return verification
}

export async function listProjectVerifications(projectIdOrSlug) {
  const project = await getProjectByIdOrSlug(projectIdOrSlug)
  return prisma.verification.findMany({
    where: { projectId: project.id },
    include: { verifier: { include: { user: true } } },
    orderBy: { createdAt: 'desc' },
  })
}

export async function pendingVerificationsForUser(user) {
  const projects = await prisma.project.findMany({
    where: {
      status: 'UNDER_VERIFICATION',
      verifiers: {
        some: {
          walletAddress: user.walletAddress.toLowerCase(),
          isAuthorized: true,
          verifications: { none: {} },
        },
      },
    },
    include: { creator: true, verifiers: true },
    orderBy: { updatedAt: 'desc' },
  })
  return projects
}

export async function myVerifications(user) {
  return prisma.verification.findMany({
    where: {
      OR: [
        { verifier: { userId: user.id } },
        { verifier: { walletAddress: user.walletAddress.toLowerCase() } },
      ],
    },
    include: { project: true, verifier: true },
    orderBy: { createdAt: 'desc' },
  })
}

export async function verificationStatus(projectIdOrSlug) {
  const project = await getProjectByIdOrSlug(projectIdOrSlug)
  const [verifiers, counts] = await prisma.$transaction([
    prisma.verifier.findMany({ where: { projectId: project.id, isAuthorized: true } }),
    prisma.verification.groupBy({
      by: ['decision'],
      where: { projectId: project.id },
      _count: { _all: true },
    }),
  ])
  const approvals = counts.find((c) => c.decision === 'APPROVED')?._count._all ?? 0
  const rejections = counts.find((c) => c.decision === 'REJECTED')?._count._all ?? 0
  const required = requiredApprovalsFor(project, verifiers.length)
  return {
    projectId: project.id,
    status: project.status,
    verifierCount: verifiers.length,
    requiredApprovals: required,
    approvals,
    rejections,
    remainingApprovals: Math.max(0, required - approvals),
  }
}
