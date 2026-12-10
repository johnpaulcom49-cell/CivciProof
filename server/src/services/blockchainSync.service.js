import { prisma } from '../config/database.js'
import { config, isContractConfigured } from '../config/environment.js'
import { latestBlockNumber, readEscrowEvents } from './blockchain.service.js'
import { findUserByWallet, notifyUser } from './notification.service.js'

const EVENT_NAMES = [
  'ProjectCreated',
  'ContributionReceived',
  'FundingTargetReached',
  'FundingClosed',
  'FundingFailed',
  'CompletionSubmitted',
  'VerifierVoted',
  'VerificationPassed',
  'VerificationFailed',
  'VerificationExpired',
  'DisputeRaised',
  'DisputeResolved',
  'PaymentReleased',
  'RefundClaimed',
  'ProjectCancelled',
]

const STATE_TO_STATUS = {
  0: 'FUNDING',
  1: 'FUNDED',
  2: 'AWAITING_COMPLETION',
  3: 'UNDER_VERIFICATION',
  4: 'CHALLENGE_PERIOD',
  5: 'DISPUTED',
  6: 'COMPLETED',
  7: 'REFUNDABLE',
  8: 'CANCELLED',
}

function walletOf(address) {
  return address ? String(address).toLowerCase() : null
}

async function projectByContractId(tx, contractProjectId) {
  return tx.project.findUnique({
    where: { contractProjectId: Number(contractProjectId) },
  })
}

async function applyEvent(tx, eventName, log) {
  const args = log.args || {}
  const contractProjectId = args.projectId !== undefined ? Number(args.projectId) : null
  const project = contractProjectId !== null
    ? await projectByContractId(tx, contractProjectId)
    : null

  switch (eventName) {
    case 'ProjectCreated': {
      if (project) {
        await tx.project.update({
          where: { id: project.id },
          data: {
            contractProjectId,
            contractAddress: config.chain.escrowAddress || null,
            transactionHash: log.transactionHash,
            status: project.status === 'DRAFT' ? 'FUNDING' : project.status,
          },
        })
        break
      }
      const creator = await findUserByWallet(args.creator)
      if (creator) {
        await tx.project.create({
          data: {
            title: String(args.name || `Contract project #${contractProjectId}`),
            slug: `contract-project-${contractProjectId}`,
            fundingTarget: BigInt(args.target || 0).toString(),
            contractorWallet: walletOf(args.contractor),
            creatorId: creator.id,
            contractProjectId,
            contractAddress: config.chain.escrowAddress || null,
            fundingDeadline: args.fundingDeadline ? new Date(Number(args.fundingDeadline) * 1000) : null,
            verificationDeadline: args.verificationDeadline ? new Date(Number(args.verificationDeadline) * 1000) : null,
            challengePeriod: args.challengePeriod ? Number(args.challengePeriod) : null,
            approvalThreshold: args.minimumApprovalBps ? Number(args.minimumApprovalBps) : 6000,
            status: 'FUNDING',
            transactionHash: log.transactionHash,
          },
        })
      }
      break
    }
    case 'ContributionReceived': {
      if (!project) break
      const contributor = await findUserByWallet(args.contributor)
      const duplicate = await tx.contribution.findUnique({
        where: { transactionHash: log.transactionHash },
      })
      if (duplicate) break
      if (contributor) {
        await tx.contribution.create({
          data: {
            projectId: project.id,
            contributorId: contributor.id,
            amount: BigInt(args.amount).toString(),
            tokenAddress: config.chain.tusd8Address.toLowerCase(),
            transactionHash: log.transactionHash,
            blockNumber: log.blockNumber,
            status: 'CONFIRMED',
          },
        })
        await tx.project.update({
          where: { id: project.id },
          data: { amountRaised: { increment: BigInt(args.amount).toString() } },
        })
      }
      await tx.transaction.upsert({
        where: {
          transactionHash_transactionType_projectId: {
            transactionHash: log.transactionHash,
            transactionType: 'CONTRIBUTION',
            projectId: project.id,
          },
        },
        create: {
          userId: contributor?.id ?? null,
          projectId: project.id,
          transactionHash: log.transactionHash,
          transactionType: 'CONTRIBUTION',
          amount: BigInt(args.amount).toString(),
          tokenAddress: config.chain.tusd8Address.toLowerCase(),
          blockNumber: log.blockNumber,
          status: 'CONFIRMED',
        },
        update: {},
      })
      break
    }
    case 'FundingTargetReached': {
      if (project) {
        await tx.project.update({ where: { id: project.id }, data: { status: 'FUNDED' } })
        await notifyUser(project.creatorId, {
          title: 'Funding target reached',
          message: `"${project.title}" reached its funding target.`,
          type: 'FUNDING_TARGET_REACHED',
          relatedProjectId: project.id,
        })
      }
      break
    }
    case 'FundingClosed': {
      if (project) {
        const status = STATE_TO_STATUS[Number(args.state)]
        if (status) {
          await tx.project.update({ where: { id: project.id }, data: { status } })
        }
      }
      break
    }
    case 'FundingFailed': {
      if (project) {
        await tx.project.update({ where: { id: project.id }, data: { status: 'REFUNDABLE' } })
      }
      break
    }
    case 'CompletionSubmitted': {
      if (project) {
        await tx.project.update({
          where: { id: project.id },
          data: { status: 'UNDER_VERIFICATION' },
        })
        await tx.projectActivity.create({
          data: {
            projectId: project.id,
            activityType: 'COMPLETION_SUBMITTED',
            description: 'Completion evidence submitted on-chain',
            metadata: {
              transactionHash: log.transactionHash,
              evidenceHash: args.evidenceHash ?? null,
              evidenceURI: args.evidenceURI ?? null,
            },
          },
        })
      }
      break
    }
    case 'VerifierVoted': {
      if (!project) break
      const wallet = walletOf(args.verifier)
      let verifier = await tx.verifier.findUnique({
        where: { projectId_walletAddress: { projectId: project.id, walletAddress: wallet } },
      })
      if (!verifier) {
        const user = await findUserByWallet(wallet)
        verifier = await tx.verifier.create({
          data: { projectId: project.id, walletAddress: wallet, userId: user?.id ?? null },
        })
      }
      await tx.verification.upsert({
        where: { transactionHash: log.transactionHash },
        create: {
          projectId: project.id,
          verifierId: verifier.id,
          decision: args.approve ? 'APPROVED' : 'REJECTED',
          reason: String(args.rationaleURI || ''),
          transactionHash: log.transactionHash,
        },
        update: {},
      })
      break
    }
    case 'VerificationPassed': {
      if (project) {
        await tx.project.update({
          where: { id: project.id },
          data: { status: 'CHALLENGE_PERIOD' },
        })
      }
      break
    }
    case 'VerificationFailed':
    case 'VerificationExpired': {
      if (project) {
        await tx.project.update({
          where: { id: project.id },
          data: { status: 'REFUNDABLE' },
        })
      }
      break
    }
    case 'DisputeRaised': {
      if (!project) break
      await tx.project.update({
        where: { id: project.id },
        data: { status: 'DISPUTED' },
      })
      const raiser = await findUserByWallet(args.raisedBy)
      if (raiser) {
        const existing = await tx.dispute.findFirst({
          where: { projectId: project.id, transactionHash: log.transactionHash },
        })
        if (!existing) {
          await tx.dispute.create({
            data: {
              projectId: project.id,
              raisedById: raiser.id,
              reason: String(args.reason || ''),
              transactionHash: log.transactionHash,
              status: 'OPEN',
            },
          })
        }
      }
      break
    }
    case 'DisputeResolved': {
      if (!project) break
      const open = await tx.dispute.findFirst({
        where: { projectId: project.id, status: { in: ['OPEN', 'UNDER_REVIEW'] } },
        orderBy: { createdAt: 'asc' },
      })
      if (open) {
        await tx.dispute.update({
          where: { id: open.id },
          data: {
            status: 'RESOLVED',
            resolution: String(args.resolutionURI || ''),
            transactionHash: log.transactionHash,
            resolvedAt: new Date(),
          },
        })
      }
      await tx.project.update({
        where: { id: project.id },
        data: { status: args.releaseFunds ? 'COMPLETED' : 'REFUNDABLE' },
      })
      break
    }
    case 'PaymentReleased': {
      if (project) {
        await tx.project.update({
          where: { id: project.id },
          data: { status: 'COMPLETED' },
        })
        const contractor = await findUserByWallet(args.contractor)
        await tx.transaction.upsert({
          where: {
            transactionHash_transactionType_projectId: {
              transactionHash: log.transactionHash,
              transactionType: 'PAYMENT_RELEASE',
              projectId: project.id,
            },
          },
          create: {
            userId: contractor?.id ?? null,
            projectId: project.id,
            transactionHash: log.transactionHash,
            transactionType: 'PAYMENT_RELEASE',
            amount: BigInt(args.amount).toString(),
            tokenAddress: config.chain.tusd8Address.toLowerCase(),
            blockNumber: log.blockNumber,
            status: 'CONFIRMED',
          },
          update: {},
        })
        if (contractor) {
          await notifyUser(contractor.id, {
            title: 'Contractor payment released',
            message: `Escrow was released for "${project.title}".`,
            type: 'PAYMENT_RELEASED',
            relatedProjectId: project.id,
          })
        }
      }
      break
    }
    case 'RefundClaimed': {
      if (!project) break
      const contributor = await findUserByWallet(args.contributor)
      if (contributor) {
        const record = await tx.contribution.findFirst({
          where: {
            projectId: project.id,
            contributorId: contributor.id,
            status: 'CONFIRMED',
          },
        })
        if (record && record.amount.toString() === BigInt(args.amount).toString()) {
          await tx.contribution.update({
            where: { id: record.id },
            data: { status: 'REFUNDED' },
          })
        }
      }
      await tx.transaction.upsert({
        where: {
          transactionHash_transactionType_projectId: {
            transactionHash: log.transactionHash,
            transactionType: 'REFUND',
            projectId: project.id,
          },
        },
        create: {
          userId: contributor?.id ?? null,
          projectId: project.id,
          transactionHash: log.transactionHash,
          transactionType: 'REFUND',
          amount: BigInt(args.amount).toString(),
          tokenAddress: config.chain.tusd8Address.toLowerCase(),
          blockNumber: log.blockNumber,
          status: 'CONFIRMED',
        },
        update: {},
      })
      break
    }
    case 'ProjectCancelled': {
      if (project) {
        await tx.project.update({
          where: { id: project.id },
          data: { status: 'CANCELLED' },
        })
      }
      break
    }
    default:
      break
  }
}

/**
 * Process one batch of confirmed blocks. The cursor (SyncState) advances
 * only after the whole batch is committed, and ProcessedEvent uniqueness
 * makes replays after a crash safe.
 */
export async function syncEventsOnce() {
  if (!isContractConfigured()) {
    return { skipped: true, reason: 'CHAIN_NOT_CONFIGURED' }
  }

  const state = await prisma.syncState.upsert({
    where: { id: 1 },
    create: { id: 1, lastProcessedBlock: config.sync.fromBlock },
    update: {},
  })

  const latest = await latestBlockNumber()
  const from = state.lastProcessedBlock === 0n
    ? config.sync.fromBlock
    : state.lastProcessedBlock + 1n
  if (from > latest) {
    return { skipped: true, reason: 'UP_TO_DATE', lastProcessedBlock: state.lastProcessedBlock.toString() }
  }
  const to = from + BigInt(config.sync.batchBlocks - 1) > latest
    ? latest
    : from + BigInt(config.sync.batchBlocks - 1)

  const perEvent = await Promise.allSettled(
    EVENT_NAMES.map((name) => readEscrowEvents(from, to, name)),
  )
  const logs = perEvent
    .flatMap((result, index) =>
      result.status === 'fulfilled'
        ? result.value.map((log) => ({ eventName: EVENT_NAMES[index], log }))
        : [],
    )
    .sort((a, b) => {
      if (a.log.blockNumber !== b.log.blockNumber) {
        return a.log.blockNumber < b.log.blockNumber ? -1 : 1
      }
      return Number(a.log.logIndex) - Number(b.log.logIndex)
    })

  let processed = 0
  let duplicates = 0
  for (const { eventName, log } of logs) {
    try {
      await prisma.$transaction(async (tx) => {
        await tx.processedEvent.create({
          data: {
            transactionHash: log.transactionHash,
            logIndex: Number(log.logIndex),
            blockNumber: log.blockNumber,
            eventName,
            contractAddress: config.chain.escrowAddress.toLowerCase(),
          },
        })
        await applyEvent(tx, eventName, log)
      })
      processed += 1
    } catch (error) {
      if (error && error.code === 'P2002') {
        duplicates += 1
        continue
      }
      throw error
    }
  }

  await prisma.syncState.update({
    where: { id: 1 },
    data: { lastProcessedBlock: to },
  })

  return { skipped: false, fromBlock: from.toString(), toBlock: to.toString(), processed, duplicates }
}

let timer = null
export function startEventSyncLoop() {
  if (timer) return timer
  const run = async () => {
    try {
      const result = await syncEventsOnce()
      if (result.processed) {
        console.log('[sync]', result)
      }
    } catch (error) {
      console.error('[sync] failed, will retry next interval:', error.message)
    }
  }
  run()
  timer = setInterval(run, config.sync.intervalMs)
  timer.unref?.()
  return timer
}

export function stopEventSyncLoop() {
  if (timer) clearInterval(timer)
  timer = null
}
