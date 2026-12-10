import {
  decodeEventLog,
  formatUnits,
  isAddress,
  keccak256,
  parseUnits,
} from 'viem'
import appConfig from '@/config/env'
import {
  civicProofContracts,
  isEscrowConfigured,
  requireEscrowAddress,
} from '@/config/contracts'
import { publicClient, fetchTokenAllowance } from '@/services/network'
import {
  assertWalletOnQday,
  createInjectedWalletClient,
  getConnectedAccount,
  parseTokenAmount,
  sendTokenApproval,
  TOKEN_DECIMALS,
} from '@/services/token'

const ABI = civicProofContracts.escrow.abi
const METADATA_PREFIX = 'data:application/json;base64,'
const MAX_METADATA_BYTES = 6_000

export const ESCROW_STATES = [
  'Funding',
  'Funded',
  'Awaiting Completion',
  'Under Verification',
  'Challenge Period',
  'Disputed',
  'Completed',
  'Refundable',
  'Cancelled',
]

export const ESCROW_STATE_META = {
  0: { status: 'funding', label: 'Funding' },
  1: { status: 'funded', label: 'Funded' },
  2: { status: 'awaiting_completion', label: 'Awaiting Completion' },
  3: { status: 'verification', label: 'Under Verification' },
  4: { status: 'challenge_period', label: 'Challenge Period' },
  5: { status: 'disputed', label: 'Disputed' },
  6: { status: 'completed', label: 'Completed' },
  7: { status: 'refund_available', label: 'Refundable' },
  8: { status: 'cancelled', label: 'Cancelled' },
}

export const PROJECT_STATE = Object.freeze({
  Funding: 0,
  Funded: 1,
  AwaitingCompletion: 2,
  UnderVerification: 3,
  ChallengePeriod: 4,
  Disputed: 5,
  Completed: 6,
  Refundable: 7,
  Cancelled: 8,
})

export { isEscrowConfigured }

export function onChainProjectId(projectId) {
  const match = String(projectId || '').match(/^chain-(\d+)$/)
  if (!match) return null
  const parsed = Number.parseInt(match[1], 10)
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null
}

export function projectRouteId(contractProjectId) {
  return `chain-${contractProjectId}`
}

export function escrowStateMeta(state) {
  return ESCROW_STATE_META[Number(state)] || ESCROW_STATE_META[0]
}

function requireAddress() {
  return requireEscrowAddress()
}

function tokenNumber(value) {
  if (value === null || value === undefined) return 0
  return Number(formatUnits(BigInt(value), TOKEN_DECIMALS))
}

function isoFromUnix(value) {
  const seconds = Number(value)
  if (!Number.isFinite(seconds) || seconds <= 0) return null
  return new Date(seconds * 1000).toISOString()
}

function dateInputToUnix(value, { endOfDay = true } = {}) {
  if (!value) return 0
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(String(value))
    ? `${value}T${endOfDay ? '23:59:59' : '00:00:00'}.000Z`
    : String(value)
  const time = new Date(normalized).getTime()
  return Number.isFinite(time) ? Math.floor(time / 1000) : 0
}

function bytesToBase64(bytes) {
  let binary = ''
  for (let index = 0; index < bytes.length; index += 1) {
    binary += String.fromCharCode(bytes[index])
  }
  return btoa(binary)
}

function base64ToText(value) {
  const binary = atob(value)
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

export function encodeProjectMetadata({ form, evidence }) {
  const metadata = {
    v: 1,
    name: String(form.title || '').trim(),
    category: String(form.category || '').trim(),
    community: String(form.community || '').trim(),
    location: String(form.location || '').trim(),
    locationDescription: String(form.locationDescription || '').trim(),
    description: String(form.description || '').trim(),
    problem: String(form.problem || '').trim(),
    contractorDescription: String(form.contractorDescription || '').trim(),
    createdAt: new Date().toISOString(),
    evidence: {
      coverHash: evidence?.cover?.hash || null,
      photos: (evidence?.photos || []).map((photo) => ({
        name: photo.name,
        hash: photo.hash,
      })),
      documents: (evidence?.documents || []).map((document) => ({
        name: document.name,
        hash: document.hash,
      })),
    },
    legal: {
      fundingTargetNote:
        'Contributions are held in escrow and released only after verification and the challenge period.',
    },
  }

  const json = JSON.stringify(metadata)
  const bytes = new TextEncoder().encode(json)
  if (bytes.length > MAX_METADATA_BYTES) {
    throw new Error(
      'The project details are too large to publish as on-chain metadata. Shorten the description or remove some evidence references.',
    )
  }

  return {
    metadata,
    metadataHash: keccak256(bytes),
    metadataURI: `${METADATA_PREFIX}${bytesToBase64(bytes)}`,
  }
}

export function decodeProjectMetadata(uri) {
  try {
    if (!uri || typeof uri !== 'string') return null

    if (uri.startsWith(METADATA_PREFIX)) {
      return JSON.parse(base64ToText(uri.slice(METADATA_PREFIX.length)))
    }

    if (uri.startsWith('data:application/json')) {
      const comma = uri.indexOf(',')
      if (comma === -1) return null
      return JSON.parse(decodeURIComponent(uri.slice(comma + 1)))
    }

    return null
  } catch {
    return null
  }
}

const COMPLETION_PREFIX = 'data:application/json;base64,'
const MAX_COMPLETION_BYTES = 3_500
const DISPUTE_PREFIX = 'civicproof-dispute:v1:'

function fileManifest(items) {
  return (items || []).map((item) => ({
    name: String(item.name || 'evidence').slice(0, 120),
    hash: item.hash || null,
    type: item.type || null,
  }))
}

export function encodeCompletionEvidence({
  description,
  before,
  after,
  documents,
}) {
  const manifest = {
    v: 1,
    kind: 'civicproof.completion',
    description: String(description || '').trim(),
    before: fileManifest(before),
    after: fileManifest(after),
    documents: fileManifest(documents),
    note: 'Photographs are supporting evidence, not independent proof that the work meets technical standards.',
    submittedAt: new Date().toISOString(),
  }

  const bytes = new TextEncoder().encode(JSON.stringify(manifest))
  if (bytes.length > MAX_COMPLETION_BYTES) {
    throw new Error(
      'The completion evidence is too large for the on-chain evidence URI. Remove some files or shorten the description.',
    )
  }

  return {
    manifest,
    evidenceHash: keccak256(bytes),
    evidenceURI: `${COMPLETION_PREFIX}${bytesToBase64(bytes)}`,
  }
}

export function decodeCompletionEvidence(uri) {
  try {
    if (!uri || typeof uri !== 'string') return null
    if (!uri.startsWith(COMPLETION_PREFIX)) return null
    const parsed = JSON.parse(base64ToText(uri.slice(COMPLETION_PREFIX.length)))
    if (!parsed || parsed.kind !== 'civicproof.completion') return null
    return parsed
  } catch {
    return null
  }
}

export function encodeDisputeReason({ reason, evidenceURI }) {
  const text = String(reason || '').trim()
  const evidence = String(evidenceURI || '').trim()
  if (!evidence) return text

  const packed = `${DISPUTE_PREFIX}${JSON.stringify({
    reason: text,
    evidence,
  })}`
  if (new TextEncoder().encode(packed).length <= 1_000) return packed

  return text
}

export function decodeDisputeReason(value) {
  const text = String(value || '')
  if (!text) return { reason: '', evidence: null }
  if (!text.startsWith(DISPUTE_PREFIX)) return { reason: text, evidence: null }

  try {
    const parsed = JSON.parse(text.slice(DISPUTE_PREFIX.length))
    return {
      reason: String(parsed.reason || ''),
      evidence: parsed.evidence ? String(parsed.evidence) : null,
    }
  } catch {
    return { reason: text, evidence: null }
  }
}

export async function readProjectCount() {
  if (!isEscrowConfigured) return 0
  const count = await publicClient.readContract({
    address: requireAddress(),
    abi: ABI,
    functionName: 'projectCount',
  })
  return Number(count)
}

export async function readProject(contractProjectId) {
  const id = BigInt(contractProjectId)
  const address = requireAddress()

  const [raw, verifiers, required] = await Promise.all([
    publicClient.readContract({
      address,
      abi: ABI,
      functionName: 'getProject',
      args: [id],
    }),
    publicClient.readContract({
      address,
      abi: ABI,
      functionName: 'getVerifiers',
      args: [id],
    }),
    publicClient.readContract({
      address,
      abi: ABI,
      functionName: 'requiredApprovals',
      args: [id],
    }),
  ])

  const metadata = decodeProjectMetadata(raw.metadataURI) || {}
  const completionEvidence = decodeCompletionEvidence(raw.evidenceURI)
  const dispute = decodeDisputeReason(raw.disputeReason)
  const state = Number(raw.state)
  const meta = escrowStateMeta(state)
  const targetRaw = BigInt(raw.target)
  const raisedRaw = BigInt(raw.totalRaised)

  return {
    id: projectRouteId(contractProjectId),
    contractProjectId: Number(contractProjectId),
    name: raw.name || metadata.name || `Project #${contractProjectId}`,
    community: metadata.community || '',
    location: metadata.location || '',
    locationDescription: metadata.locationDescription || '',
    category: metadata.category || 'Other',
    summary:
      metadata.description?.slice(0, 180) ||
      metadata.problem?.slice(0, 180) ||
      'On-chain community infrastructure project.',
    description: metadata.description || '',
    problem: metadata.problem || '',
    image: null,
    imageAlt: `No cover image stored on-chain for ${raw.name}`,
    target: tokenNumber(targetRaw),
    targetRaw,
    raised: tokenNumber(raisedRaw),
    raisedRaw,
    contributors: Number(raw.contributorCount),
    deadline: isoFromUnix(raw.fundingDeadline),
    createdAt: metadata.createdAt || null,
    status: meta.status,
    state,
    stateLabel: meta.label,
    featured: false,
    contractor: raw.contractor,
    contractorAddress: raw.contractor,
    contractorDescription: metadata.contractorDescription || '',
    verifierAddresses: verifiers,
    verifierCount: verifiers.length,
    requiredApprovals: Number(required),
    minimumApprovalPercentage:
      Number(raw.minimumApprovalBps) / 100,
    minimumApprovalBps: Number(raw.minimumApprovalBps),
    verificationDeadline: isoFromUnix(raw.verificationDeadline),
    challengePeriodDays: Number(raw.challengePeriod) / 86400,
    challengePeriodSeconds: Number(raw.challengePeriod),
    challengeEndsAt: isoFromUnix(raw.challengeEndsAt),
    disputeResolver: raw.disputeResolver,
    creator: raw.creator,
    approvalCount: Number(raw.approvalCount),
    rejectionCount: Number(raw.rejectionCount),
    evidenceHash: raw.evidenceHash,
    evidenceURI: raw.evidenceURI,
    completionEvidence,
    disputeReason: dispute.reason,
    disputeEvidence: dispute.evidence,
    rawDisputeReason: raw.disputeReason,
    resolutionURI: raw.resolutionURI,
    metadataHash: raw.metadataHash,
    metadataURI: raw.metadataURI,
    verification: [
      `${verifiers.length} registered verifier wallet${verifiers.length === 1 ? '' : 's'}`,
      `${Number(required)} approval${Number(required) === 1 ? '' : 's'} required`,
      `${Number(raw.challengePeriod) / 86400}-day challenge period`,
      `Disputes resolved by ${raw.disputeResolver}`,
    ],
    evidence: {
      cover: null,
      photos: metadata.evidence?.photos || [],
      documents: metadata.evidence?.documents || [],
      coverHash: metadata.evidence?.coverHash || null,
      metadataHash: raw.metadataHash,
      completionHash: raw.evidenceHash,
      completionURI: raw.evidenceURI,
      completion: completionEvidence,
    },
    isDemo: false,
    isLocalDraft: false,
    isOnChain: true,
    publication: {
      mode: 'on-chain',
      onChain: true,
      contractAddress: address,
      onChainProjectId: Number(contractProjectId),
      transactionHash: null,
      savedAt: metadata.createdAt || null,
      updatedAt: null,
    },
    contract: raw,
  }
}

export async function readProjects() {
  if (!isEscrowConfigured) return []
  const count = await readProjectCount()
  if (!count) return []

  const ids = Array.from({ length: Math.min(count, 100) }, (_, index) => index + 1)
  const results = await Promise.allSettled(ids.map((id) => readProject(id)))
  return results
    .filter((result) => result.status === 'fulfilled')
    .map((result) => result.value)
    .sort((a, b) => b.contractProjectId - a.contractProjectId)
}

const EVENT_DEFINITIONS = [
  { name: 'ProjectCreated', label: 'Project created', kind: 'system' },
  { name: 'ContributionReceived', label: 'Contribution', kind: 'contribution' },
  { name: 'FundingTargetReached', label: 'Funding target reached', kind: 'system' },
  { name: 'FundingClosed', label: 'Funding closed', kind: 'system' },
  { name: 'FundingFailed', label: 'Funding failed', kind: 'system' },
  { name: 'CompletionSubmitted', label: 'Completion submitted', kind: 'system' },
  { name: 'VerifierVoted', label: 'Verifier vote', kind: 'vote' },
  { name: 'VerificationPassed', label: 'Verification passed', kind: 'vote' },
  { name: 'VerificationFailed', label: 'Verification failed', kind: 'vote' },
  { name: 'VerificationExpired', label: 'Verification expired', kind: 'vote' },
  { name: 'DisputeRaised', label: 'Dispute raised', kind: 'dispute' },
  { name: 'DisputeResolved', label: 'Dispute resolved', kind: 'dispute' },
  { name: 'PaymentReleased', label: 'Payment released', kind: 'release' },
  { name: 'RefundClaimed', label: 'Refund claimed', kind: 'refund' },
  { name: 'ProjectCancelled', label: 'Project cancelled', kind: 'system' },
]

function describeEvent(definition, args) {
  switch (definition.name) {
    case 'ContributionReceived':
      return `from ${args.contributor}`
    case 'VerifierVoted':
      return `${args.verifier} voted ${args.approve ? 'approve' : 'reject'}`
    case 'PaymentReleased':
      return `to ${args.contractor}`
    case 'RefundClaimed':
      return `to ${args.contributor}`
    case 'DisputeRaised':
      return args.reason || 'Dispute opened'
    case 'DisputeResolved':
      return args.releaseFunds ? 'Resolver released funds' : 'Resolver opened refunds'
    case 'ProjectCreated':
      return `Contract project #${args.projectId}`
    default:
      return null
  }
}

function eventActor(definition, args) {
  switch (definition.name) {
    case 'ProjectCreated':
      return args.creator || null
    case 'ContributionReceived':
      return args.contributor || null
    case 'CompletionSubmitted':
      return args.contractor || null
    case 'VerifierVoted':
      return args.verifier || null
    case 'DisputeRaised':
      return args.raisedBy || null
    case 'DisputeResolved':
      return args.resolver || null
    case 'PaymentReleased':
      return args.contractor || null
    case 'RefundClaimed':
      return args.contributor || null
    case 'ProjectCancelled':
      return args.creator || null
    default:
      return null
  }
}

function eventAmount(definition, args) {
  if (definition.name === 'ContributionReceived') return args.amount
  if (definition.name === 'PaymentReleased') return args.amount
  if (definition.name === 'RefundClaimed') return args.amount
  if (definition.name === 'FundingTargetReached') return args.totalRaised
  if (definition.name === 'FundingFailed') return args.totalRaised
  return null
}

export async function readProjectEvents(contractProjectId) {
  if (!isEscrowConfigured) return []
  const address = requireAddress()
  const projectId = BigInt(contractProjectId)

  const results = await Promise.allSettled(
    EVENT_DEFINITIONS.map(async (definition) => {
      const logs = await publicClient.getContractEvents({
        address,
        abi: ABI,
        eventName: definition.name,
        args: { projectId },
        fromBlock: BigInt(civicProofContracts.escrow.deploymentBlock || 0),
        toBlock: 'latest',
      })
      return logs.map((log) => ({ definition, log }))
    }),
  )

  const found = results
    .filter((result) => result.status === 'fulfilled')
    .flatMap((result) => result.value)

  const blockNumbers = [
    ...new Set(found.map((entry) => entry.log.blockNumber?.toString())),
  ].filter(Boolean)

  const timestamps = new Map()
  await Promise.all(
    blockNumbers.map(async (blockNumber) => {
      try {
        const block = await publicClient.getBlock({
          blockNumber: BigInt(blockNumber),
        })
        timestamps.set(
          blockNumber,
          new Date(Number(block.timestamp) * 1000).toISOString(),
        )
      } catch {
        timestamps.set(blockNumber, null)
      }
    }),
  )

  return found
    .map(({ definition, log }) => {
      const args = log.args || {}
      const amount = eventAmount(definition, args)
      const blockNumber = log.blockNumber?.toString()
      return {
        id: `${definition.name}-${log.transactionHash}-${log.logIndex}`,
        type: definition.label,
        detail: describeEvent(definition, args),
        kind: definition.kind,
        amount: amount === null || amount === undefined ? null : tokenNumber(amount),
        amountRaw: amount ?? null,
        status: definition.kind,
        date: timestamps.get(blockNumber) || null,
        hash: log.transactionHash,
        blockNumber,
        actor: eventActor(definition, args),
      }
    })
    .sort((a, b) => {
      const aBlock = Number(a.blockNumber || 0)
      const bBlock = Number(b.blockNumber || 0)
      if (aBlock !== bBlock) return bBlock - aBlock
      return String(b.id).localeCompare(String(a.id))
    })
}

/**
 * Every escrow event acted on by one wallet across all projects: its
 * contributions, votes, disputes, refunds, contractor payments and creations.
 * Events carry the actor address from their indexed arguments, so refunded
 * contributions remain visible after their balance has been claimed to zero.
 */
export async function readWalletEscrowActivity(address) {
  if (!isEscrowConfigured || !isAddress(address)) return []
  const wallet = address.toLowerCase()
  const projects = await readProjects()
  const perProject = await Promise.allSettled(
    projects.map(async (project) => {
      const events = await readProjectEvents(project.contractProjectId)
      return events
        .filter((event) => event.actor?.toLowerCase() === wallet)
        .map((event) => ({
          ...event,
          projectName: project.name,
          projectId: project.contractProjectId,
          projectRouteId: project.id,
        }))
    }),
  )
  return perProject
    .filter((result) => result.status === 'fulfilled')
    .flatMap((result) => result.value)
    .sort((a, b) => Number(b.blockNumber || 0) - Number(a.blockNumber || 0))
}

export async function readContribution(contractProjectId, address) {
  if (!isAddress(address)) return 0n
  return publicClient.readContract({
    address: requireAddress(),
    abi: ABI,
    functionName: 'contributions',
    args: [BigInt(contractProjectId), address],
  })
}

export async function readHasVoted(contractProjectId, address) {
  if (!isEscrowConfigured || !isAddress(address)) return false
  return publicClient.readContract({
    address: requireAddress(),
    abi: ABI,
    functionName: 'hasVoted',
    args: [BigInt(contractProjectId), address],
  })
}

export async function readWalletContributions(address) {
  if (!isEscrowConfigured || !isAddress(address)) return []
  const projects = await readProjects()
  const rows = await Promise.all(
    projects.map(async (project) => {
      const raw = await readContribution(project.contractProjectId, address)
      return raw > 0n
        ? {
            ...project,
            contributionRaw: raw,
            contribution: tokenNumber(raw),
            claimable:
              project.status === 'refund_available' ||
              project.state === PROJECT_STATE.Refundable,
          }
        : null
    }),
  )
  return rows.filter(Boolean)
}

export async function readVerifierCases(address) {
  if (!isEscrowConfigured || !isAddress(address)) return []
  const projects = await readProjects()
  return projects.filter(
    (project) =>
      project.verifierAddresses
        .map((item) => item.toLowerCase())
        .includes(address.toLowerCase()) &&
      [
        PROJECT_STATE.UnderVerification,
        PROJECT_STATE.ChallengePeriod,
        PROJECT_STATE.Disputed,
      ].includes(project.state),
  )
}

export async function readProjectHeldFunds(contractProjectId) {
  if (!isEscrowConfigured) return 0n
  const address = requireAddress()
  const id = BigInt(contractProjectId)
  const contributors = await publicClient.readContract({
    address,
    abi: ABI,
    functionName: 'getContributors',
    args: [id],
  })
  if (!contributors.length) return 0n
  const amounts = await Promise.all(
    contributors.map((contributor) =>
      publicClient.readContract({
        address,
        abi: ABI,
        functionName: 'contributions',
        args: [id, contributor],
      }),
    ),
  )
  return amounts.reduce((sum, amount) => sum + BigInt(amount), 0n)
}

async function blockTimestampMap(blockNumbers) {
  const unique = [...new Set(blockNumbers.filter(Boolean))].map(String)
  const map = new Map()
  await Promise.all(
    unique.map(async (blockNumber) => {
      try {
        const block = await publicClient.getBlock({
          blockNumber: BigInt(blockNumber),
        })
        map.set(
          Number(blockNumber),
          new Date(Number(block.timestamp) * 1000).toISOString(),
        )
      } catch {
        map.set(Number(blockNumber), null)
      }
    }),
  )
  return map
}

export async function readVerifierVotes(contractProjectId) {
  if (!isEscrowConfigured) return []
  const logs = await publicClient.getContractEvents({
    address: requireAddress(),
    abi: ABI,
    eventName: 'VerifierVoted',
    args: { projectId: BigInt(contractProjectId) },
    fromBlock: BigInt(civicProofContracts.escrow.deploymentBlock || 0),
    toBlock: 'latest',
  })
  const timestamps = await blockTimestampMap(
    logs.map((log) => log.blockNumber),
  )
  return logs
    .map((log) => ({
      id: `${log.transactionHash}-${log.logIndex}`,
      verifier: log.args.verifier,
      approve: Boolean(log.args.approve),
      rationale: String(log.args.rationaleURI || ''),
      approvals: Number(log.args.approvals || 0),
      rejections: Number(log.args.rejections || 0),
      hash: log.transactionHash,
      blockNumber: log.blockNumber?.toString() || null,
      date: timestamps.get(Number(log.blockNumber)) || null,
    }))
    .sort((a, b) => Number(a.blockNumber || 0) - Number(b.blockNumber || 0))
}

export async function readVerificationCases() {
  if (!isEscrowConfigured) return []
  const projects = await readProjects()
  return projects.filter((project) =>
    [
      PROJECT_STATE.AwaitingCompletion,
      PROJECT_STATE.UnderVerification,
      PROJECT_STATE.ChallengePeriod,
      PROJECT_STATE.Disputed,
      PROJECT_STATE.Completed,
      PROJECT_STATE.Refundable,
    ].includes(project.state),
  )
}

export function refundReasonForProject(project) {
  if (!project || project.state !== PROJECT_STATE.Refundable) return null
  if (project.disputeReason || project.resolutionURI) {
    return 'The dispute resolver opened refunds instead of releasing payment.'
  }
  if (Number(project.raisedRaw || 0) < Number(project.targetRaw || 0)) {
    return 'The funding target was not reached before the deadline.'
  }
  if (
    Number(project.approvalCount || 0) < Number(project.requiredApprovals || 0)
  ) {
    return 'Verification failed or did not reach the required approval threshold.'
  }
  return 'The contract opened refunds after verification or the challenge period.'
}

export async function prepareContribution({
  project,
  amount,
  walletAddress,
}) {
  const amountRaw = parseTokenAmount(amount)
  if (!project || project.state > PROJECT_STATE.Funded) {
    throw new Error('This project is no longer accepting contributions.')
  }
  if (project.deadline && new Date(project.deadline).getTime() <= Date.now()) {
    throw new Error('The funding deadline for this project has passed.')
  }

  const [balanceRaw, allowance] = await Promise.all([
    publicClient.readContract({
      address: civicProofContracts.token.address,
      abi: (await import('@/services/chain')).ERC20_ABI,
      functionName: 'balanceOf',
      args: [walletAddress],
    }),
    fetchTokenAllowance({
      owner: walletAddress,
      spender: requireAddress(),
    }),
  ])

  if (balanceRaw < amountRaw) {
    throw new Error('Insufficient tUSD8 balance for this contribution.')
  }

  const allowanceRaw = allowance?.raw ?? 0n
  const needsApproval = allowanceRaw < amountRaw

  return {
    amountRaw,
    amountFormatted: formatUnits(amountRaw, TOKEN_DECIMALS),
    balanceRaw,
    balanceFormatted: formatUnits(balanceRaw, TOKEN_DECIMALS),
    allowanceRaw,
    needsApproval,
    spender: requireAddress(),
  }
}

function receiptSucceeded(receipt) {
  return receipt?.status === 'success'
}

function findCreatedProjectId(receipt) {
  for (const log of receipt?.logs || []) {
    try {
      const decoded = decodeEventLog({
        abi: ABI,
        data: log.data,
        topics: log.topics,
      })
      if (decoded.eventName === 'ProjectCreated') {
        return Number(decoded.args.projectId)
      }
    } catch {
      // Not a CivicProofEscrow event.
    }
  }
  return null
}

async function writeEscrow({ provider, functionName, args }) {
  const account = await getConnectedAccount(provider)
  await assertWalletOnQday(provider)
  const walletClient = createInjectedWalletClient(provider)
  return walletClient.writeContract({
    account,
    chain: walletClient.chain,
    address: requireAddress(),
    abi: ABI,
    functionName,
    args,
  })
}

export async function createProjectOnChain({
  provider,
  form,
  evidence,
  onStatus,
}) {
  const account = await getConnectedAccount(provider)
  await assertWalletOnQday(provider)

  const { metadataHash, metadataURI } = encodeProjectMetadata({ form, evidence })
  const verifiers = String(form.verifierAddresses || '')
    .split(/[\s,;]+/)
    .map((item) => item.trim())
    .filter(Boolean)
  const targetRaw = parseUnits(String(form.target || '0'), TOKEN_DECIMALS)
  const fundingDeadline = dateInputToUnix(form.fundingDeadline)
  const verificationDeadline = dateInputToUnix(form.verificationDeadline)

  if (!verifiers.length) throw new Error('At least one verifier is required.')
  if (targetRaw <= 0n) throw new Error('The funding target must be positive.')
  if (!fundingDeadline || !verificationDeadline) {
    throw new Error('Both funding and verification deadlines are required.')
  }

  onStatus?.('wallet')

  const walletClient = createInjectedWalletClient(provider)
  const hash = await walletClient.writeContract({
    account,
    chain: walletClient.chain,
    address: requireAddress(),
    abi: ABI,
    functionName: 'createProject',
    args: [
      {
        name: String(form.title || '').trim(),
        metadataURI,
        metadataHash,
        target: targetRaw,
        fundingDeadline: BigInt(fundingDeadline),
        verificationDeadline: BigInt(verificationDeadline),
        challengePeriod: BigInt(
          Math.round(Number(form.challengePeriod || 0) * 86400),
        ),
        minimumApprovalBps: Math.round(
          Number(form.minimumApproval || 0) * 100,
        ),
        contractor: String(form.contractorAddress || '').trim(),
        disputeResolver: String(form.disputeResolver || '').trim(),
        verifiers,
      },
    ],
  })

  onStatus?.('pending', { hash })
  const receipt = await publicClient.waitForTransactionReceipt({ hash })
  if (!receiptSucceeded(receipt)) {
    throw new Error('The project transaction reverted on QDay Aevum.')
  }

  const createdId = findCreatedProjectId(receipt)
  if (!createdId) {
    throw new Error(
      'The transaction succeeded but no ProjectCreated event was found.',
    )
  }

  const project = await readProject(createdId)
  onStatus?.('confirmed', { hash, receipt, project })
  return { hash, receipt, projectId: createdId, project }
}

export async function approveEscrowAllowance({
  provider,
  amount,
  onStatus,
}) {
  onStatus?.('wallet')
  const result = await sendTokenApproval({
    provider,
    spender: requireAddress(),
    amount,
  })
  onStatus?.('pending', result)
  const receipt = await publicClient.waitForTransactionReceipt({
    hash: result.hash,
  })
  if (!receiptSucceeded(receipt)) {
    throw new Error('The tUSD8 approval transaction reverted.')
  }
  onStatus?.('confirmed', { ...result, receipt })
  return { ...result, receipt }
}

export async function contributeToProject({
  provider,
  contractProjectId,
  amountRaw,
  onStatus,
}) {
  if (amountRaw <= 0n) throw new Error('The amount must be positive.')

  onStatus?.('wallet')
  const hash = await writeEscrow({
    provider,
    functionName: 'contribute',
    args: [BigInt(contractProjectId), amountRaw],
  })

  onStatus?.('pending', { hash })
  const receipt = await publicClient.waitForTransactionReceipt({ hash })
  if (!receiptSucceeded(receipt)) {
    throw new Error('The contribution transaction reverted.')
  }

  const project = await readProject(contractProjectId)
  onStatus?.('confirmed', { hash, receipt, project })
  return { hash, receipt, project }
}

async function simpleWrite({
  provider,
  functionName,
  args,
  pendingMessage,
  onStatus,
}) {
  onStatus?.('wallet')
  const hash = await writeEscrow({ provider, functionName, args })
  onStatus?.('pending', { hash })
  const receipt = await publicClient.waitForTransactionReceipt({ hash })
  if (!receiptSucceeded(receipt)) {
    throw new Error(pendingMessage || 'The transaction reverted.')
  }
  onStatus?.('confirmed', { hash, receipt })
  return { hash, receipt }
}

export function closeFunding({ provider, contractProjectId, onStatus }) {
  return simpleWrite({
    provider,
    functionName: 'closeFunding',
    args: [BigInt(contractProjectId)],
    pendingMessage: 'The funding close transaction reverted.',
    onStatus,
  })
}

export function submitCompletion({
  provider,
  contractProjectId,
  evidenceHash,
  evidenceURI,
  onStatus,
}) {
  return simpleWrite({
    provider,
    functionName: 'submitCompletion',
    args: [BigInt(contractProjectId), evidenceHash, evidenceURI],
    pendingMessage: 'The completion submission reverted.',
    onStatus,
  })
}

export function voteOnCompletion({
  provider,
  contractProjectId,
  approve,
  rationaleURI = '',
  onStatus,
}) {
  return simpleWrite({
    provider,
    functionName: 'voteOnCompletion',
    args: [BigInt(contractProjectId), Boolean(approve), rationaleURI],
    pendingMessage: 'The verification vote reverted.',
    onStatus,
  })
}

export function expireVerification({ provider, contractProjectId, onStatus }) {
  return simpleWrite({
    provider,
    functionName: 'expireVerification',
    args: [BigInt(contractProjectId)],
    pendingMessage: 'The verification expiration transaction reverted.',
    onStatus,
  })
}

export function releasePayment({ provider, contractProjectId, onStatus }) {
  return simpleWrite({
    provider,
    functionName: 'releasePayment',
    args: [BigInt(contractProjectId)],
    pendingMessage: 'The escrow release reverted.',
    onStatus,
  })
}

export function claimRefund({ provider, contractProjectId, onStatus }) {
  return simpleWrite({
    provider,
    functionName: 'claimRefund',
    args: [BigInt(contractProjectId)],
    pendingMessage: 'The refund claim reverted.',
    onStatus,
  })
}

export function raiseDispute({
  provider,
  contractProjectId,
  reason,
  evidenceURI = '',
  onStatus,
}) {
  return simpleWrite({
    provider,
    functionName: 'raiseDispute',
    args: [
      BigInt(contractProjectId),
      encodeDisputeReason({ reason, evidenceURI }),
    ],
    pendingMessage: 'The dispute transaction reverted.',
    onStatus,
  })
}

export function resolveDispute({
  provider,
  contractProjectId,
  releaseFunds,
  resolutionURI,
  onStatus,
}) {
  return simpleWrite({
    provider,
    functionName: 'resolveDispute',
    args: [BigInt(contractProjectId), Boolean(releaseFunds), resolutionURI],
    pendingMessage: 'The dispute resolution transaction reverted.',
    onStatus,
  })
}

export function cancelProject({ provider, contractProjectId, onStatus }) {
  return simpleWrite({
    provider,
    functionName: 'cancelProject',
    args: [BigInt(contractProjectId)],
    pendingMessage: 'The cancellation transaction reverted.',
    onStatus,
  })
}

export function describeEscrowError(error) {
  const text = [
    error?.shortMessage,
    error?.message,
    error?.details,
    error?.cause?.message,
    error?.cause?.shortMessage,
  ]
    .filter(Boolean)
    .join(' ')

  const code =
    error?.code ??
    error?.cause?.code ??
    error?.cause?.cause?.code ??
    null

  if (
    code === 4001 ||
    /user rejected|declined|rejected the request/i.test(text)
  ) {
    return 'The wallet request was declined. Nothing was submitted.'
  }
  if (/InsufficientAllowance|insufficient allowance/i.test(text)) {
    return 'The escrow allowance is too low. Approve tUSD8 before contributing.'
  }
  if (/InsufficientBalance|insufficient balance|transfer amount exceeds/i.test(text)) {
    return 'Your wallet does not have enough tUSD8 for this transaction.'
  }
  if (/FundingWindowClosed/i.test(text)) {
    return 'The funding deadline has passed.'
  }
  if (/FundingWindowOpen/i.test(text)) {
    return 'Funding cannot be closed before the deadline.'
  }
  if (/InvalidState/i.test(text)) {
    return 'This action is not valid in the project’s current state. Refresh the project.'
  }
  if (/AlreadyVoted/i.test(text)) {
    return 'This verifier wallet has already voted on this project.'
  }
  if (/VerificationWindowClosed/i.test(text)) {
    return 'The verification deadline has passed.'
  }
  if (/NoContribution/i.test(text)) {
    return 'This wallet has no contribution to refund for this project.'
  }
  if (/Unauthorized/i.test(text)) {
    return 'This wallet is not authorized to perform that contract action.'
  }
  if (/insufficient funds/i.test(text)) {
    return `Your wallet does not have enough ${appConfig.chain.nativeCurrency.symbol} for gas.`
  }
  return (
    error?.shortMessage ||
    error?.message ||
    'The contract transaction could not be completed.'
  )
}
