/**
 * Local project storage and preparation for the future registry contract.
 *
 * Nothing in this module submits a transaction. A project created in the
 * preview is saved as a browser-local draft with `publication.onChain = false`
 * and no transaction hash. The UI must keep that distinction visible until the
 * deployed Solidity contract returns a successful receipt.
 */

import { getFundingStatusMeta } from '@/config/projectOptions'

export const PROJECT_STORAGE_KEY = 'civicproof.projects.v1'
export const PROJECTS_UPDATED_EVENT = 'civicproof:projects-updated'

const ADDRESS_PATTERN = /^0x[a-fA-F0-9]{40}$/
const DAY_MS = 24 * 60 * 60 * 1000

function hasStorage() {
  return typeof window !== 'undefined' && Boolean(window.localStorage)
}

function readAll() {
  if (!hasStorage()) return []

  try {
    const raw = window.localStorage.getItem(PROJECT_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (project) =>
        project &&
        typeof project === 'object' &&
        typeof project.id === 'string',
    )
  } catch {
    return []
  }
}

function writeAll(projects) {
  if (!hasStorage()) {
    throw new Error('Browser storage is not available in this environment.')
  }

  try {
    window.localStorage.setItem(PROJECT_STORAGE_KEY, JSON.stringify(projects))
  } catch {
    throw new Error(
      'This browser could not save the project. Local storage may be full or disabled.',
    )
  }

  window.dispatchEvent(new Event(PROJECTS_UPDATED_EVENT))
}

export function listLocalProjects() {
  return readAll().sort(
    (a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0),
  )
}

export function getLocalProject(projectId) {
  if (!projectId) return null
  return readAll().find((project) => project.id === projectId) || null
}

export function subscribeToProjects(listener) {
  if (typeof window === 'undefined') return () => {}
  const handleUpdate = () => listener()
  window.addEventListener(PROJECTS_UPDATED_EVENT, handleUpdate)
  window.addEventListener('storage', handleUpdate)
  return () => {
    window.removeEventListener(PROJECTS_UPDATED_EVENT, handleUpdate)
    window.removeEventListener('storage', handleUpdate)
  }
}

export function deleteLocalProject(projectId) {
  const remaining = readAll().filter((project) => project.id !== projectId)
  writeAll(remaining)
}

export function isValidEvmAddress(value) {
  return ADDRESS_PATTERN.test(String(value || '').trim())
}

export function parseAddressList(value) {
  return String(value || '')
    .split(/[\s,;]+/)
    .map((address) => address.trim())
    .filter(Boolean)
}

export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  const index = Math.min(
    units.length - 1,
    Math.floor(Math.log(bytes) / Math.log(1024)),
  )
  const value = bytes / 1024 ** index
  return `${value >= 10 || index === 0 ? Math.round(value) : value.toFixed(1)} ${units[index]}`
}

export async function hashFile(file) {
  if (!file || typeof crypto === 'undefined' || !crypto.subtle) return null

  try {
    const buffer = await file.arrayBuffer()
    const digest = await crypto.subtle.digest('SHA-256', buffer)
    return Array.from(new Uint8Array(digest))
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('')
  } catch {
    return null
  }
}

/**
 * Produces a compact local preview for persisted drafts. The full file never
 * leaves the browser, and the preview is explicitly treated as a local asset,
 * not a permanent or on-chain copy.
 */
export async function createImagePreview(
  file,
  { maxWidth = 960, quality = 0.8 } = {},
) {
  if (!file || !String(file.type).startsWith('image/')) return null

  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, maxWidth / bitmap.width)
    const width = Math.max(1, Math.round(bitmap.width * scale))
    const height = Math.max(1, Math.round(bitmap.height * scale))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')
    if (!context) return null
    context.fillStyle = '#f7f8f5'
    context.fillRect(0, 0, width, height)
    context.drawImage(bitmap, 0, 0, width, height)
    bitmap.close?.()
    return canvas.toDataURL('image/jpeg', quality)
  } catch {
    return null
  }
}

function slugify(value) {
  return String(value || 'project')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'project'
}

function toIsoDate(value) {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

function addDays(value, days) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return new Date(date.getTime() + Number(days || 0) * DAY_MS).toISOString()
}

function displayDate(value) {
  const iso = toIsoDate(value)
  if (!iso) return 'a date to be confirmed'
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(iso))
}

function buildVerificationConditions(form, verifierAddresses) {
  const approval = Number(form.minimumApproval)
  const challenge = Number(form.challengePeriod)
  const resolver = String(form.disputeResolver || '').trim()

  return [
    `Only the ${verifierAddresses.length || 'named'} authorized verifier wallet${
      verifierAddresses.length === 1 ? '' : 's'
    } may vote after eligibility is confirmed.`,
    `At least ${Number.isFinite(approval) ? approval : 0}% of eligible verifiers must approve the completed work.`,
    `Verification evidence is due by ${displayDate(form.verificationDeadline)}.`,
    `A ${Number.isFinite(challenge) ? challenge : 0}-day challenge period follows approval before funds can be released.`,
    resolver
      ? `Disputes are resolved by ${resolver}.`
      : 'A dispute resolver must be named before publication.',
  ]
}

function buildTimeline(form, createdAt, updatedAt) {
  const timeline = [
    {
      date: updatedAt,
      title: 'Local draft saved',
      description:
        'Saved in this browser. No contract call has been made, so the project is not on-chain.',
      state: 'complete',
    },
    {
      date: toIsoDate(form.fundingDeadline),
      title: 'Funding deadline',
      description:
        'The funding window described in this draft closes on this date.',
      state: 'upcoming',
    },
    {
      date: toIsoDate(form.verificationDeadline),
      title: 'Verification deadline',
      description:
        'Authorized verifiers must complete their review by this date.',
      state: 'upcoming',
    },
    {
      date: addDays(form.verificationDeadline, form.challengePeriod),
      title: 'Challenge period ends',
      description:
        'The challenge window closes after this point, subject to the contract rules.',
      state: 'upcoming',
    },
  ]

  if (createdAt && createdAt !== updatedAt) {
    timeline.unshift({
      date: createdAt,
      title: 'Draft first created',
      description: 'Initial local draft record.',
      state: 'complete',
    })
  }

  return timeline
}

/**
 * Maps a local draft to the arguments a future registry/escrow contract call
 * will need. This function deliberately does not broadcast anything.
 */
export function buildContractProjectInput(project) {
  return {
    title: project.name,
    category: project.category,
    metadataHash: project.evidence?.metadataHash || null,
    fundingTarget: project.target,
    fundingDeadline: Math.floor(new Date(project.deadline).getTime() / 1000),
    contractor: project.contractorAddress,
    verifierAddresses: project.verifierAddresses || [],
    minimumApprovalBps: Number(project.minimumApprovalPercentage || 0) * 100,
    verificationDeadline: Math.floor(
      new Date(project.verificationDeadline).getTime() / 1000,
    ),
    challengePeriodSeconds: Number(project.challengePeriodDays || 0) * 86400,
    disputeResolver: project.disputeResolver,
  }
}

export function saveLocalProjectDraft({ form, evidence, existingId = null }) {
  const now = new Date().toISOString()
  const existing = existingId ? getLocalProject(existingId) : null
  const title = String(form.title || '').trim() || 'Untitled project'
  const id = existing?.id || `local-${slugify(title)}-${Date.now().toString(36)}`
  const createdAt = existing?.createdAt || now
  const verifierAddresses = parseAddressList(form.verifierAddresses)
  const cover = evidence?.cover || null
  const photos = Array.isArray(evidence?.photos) ? evidence.photos : []
  const documents = Array.isArray(evidence?.documents) ? evidence.documents : []
  const verificationConditions = buildVerificationConditions(
    form,
    verifierAddresses,
  )
  const summary = String(form.problem || form.description || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 180)

  const project = {
    id,
    name: title,
    community: String(form.community || '').trim(),
    location: String(form.location || '').trim(),
    locationDescription: String(form.locationDescription || '').trim(),
    category: form.category || 'Other',
    summary:
      summary.length === 180 ? `${summary.slice(0, 177)}…` : summary,
    description: String(form.description || '').trim(),
    problem: String(form.problem || '').trim(),
    image: cover?.preview || null,
    imageAlt: cover
      ? `Cover image for ${title}`
      : `No cover image uploaded for ${title}`,
    target: Number(form.target) || 0,
    raised: existing?.raised || 0,
    contributors: existing?.contributors || 0,
    deadline: form.fundingDeadline || null,
    createdAt,
    updatedAt: now,
    status: 'draft',
    featured: false,
    contractor: String(form.contractorAddress || '').trim(),
    contractorAddress: String(form.contractorAddress || '').trim(),
    contractorDescription: String(form.contractorDescription || '').trim(),
    verifierAddresses,
    verifierCount: verifierAddresses.length,
    minimumApprovalPercentage: Number(form.minimumApproval) || 0,
    verificationDeadline: form.verificationDeadline || null,
    challengePeriodDays: Number(form.challengePeriod) || 0,
    disputeResolver: String(form.disputeResolver || '').trim(),
    verification: verificationConditions,
    evidence: {
      cover,
      photos,
      documents,
      metadataHash: null,
    },
    timeline: buildTimeline(form, createdAt, now),
    transactions: [],
    isDemo: false,
    isLocalDraft: true,
    publication: {
      mode: 'local-draft',
      onChain: false,
      contractAddress: null,
      onChainProjectId: null,
      transactionHash: null,
      savedAt: existing?.publication?.savedAt || now,
      updatedAt: now,
    },
  }

  const projects = readAll()
  const next = existing
    ? projects.map((item) => (item.id === id ? project : item))
    : [project, ...projects]
  writeAll(next)
  return project
}

/**
 * Placeholder for the later Solidity integration. It must only resolve after a
 * successful transaction receipt; the UI should not infer publication from a
 * submitted wallet prompt.
 */
export async function publishProjectToContract() {
  throw new Error(
    'On-chain publishing is not enabled yet. The registry and escrow contracts are not deployed.',
  )
}

export function getProjectPublicationLabel(project) {
  if (project?.publication?.onChain) {
    return 'Published on-chain'
  }
  if (project?.isLocalDraft) {
    return 'Local draft — not published on-chain'
  }
  return 'Demo project — not on-chain'
}

export function getProjectDataLabel(project) {
  if (project?.publication?.onChain) return 'On-chain'
  if (project?.isLocalDraft) return 'Draft'
  return 'Demo'
}

export function getProjectStatusDescription(status) {
  return getFundingStatusMeta(status).description
}
