import {
  PROJECT_CATEGORIES,
  VALIDATION_LIMITS,
} from '@/config/projectOptions'
import { isValidEvmAddress, parseAddressList } from '@/services/projects'

export const WIZARD_STEPS = [
  {
    id: 'information',
    title: 'Project information',
    short: 'Information',
    description: 'Describe the community, location and infrastructure problem.',
  },
  {
    id: 'funding',
    title: 'Funding details',
    short: 'Funding',
    description: 'Set the tUSD8 target, deadline and contractor wallet.',
  },
  {
    id: 'verification',
    title: 'Verification settings',
    short: 'Verification',
    description: 'Define the reviewer group and release conditions.',
  },
  {
    id: 'evidence',
    title: 'Project evidence',
    short: 'Evidence',
    description: 'Add a cover image, supporting files and location notes.',
  },
  {
    id: 'review',
    title: 'Review and submission',
    short: 'Review',
    description: 'Check the complete record before saving the draft.',
  },
]

export const IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const IMAGE_ACCEPT = IMAGE_MIME_TYPES.join(',')
export const DOCUMENT_MIME_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/csv',
  'text/plain',
  ...IMAGE_MIME_TYPES,
]
export const DOCUMENT_ACCEPT = [
  '.pdf',
  '.doc',
  '.docx',
  '.xls',
  '.xlsx',
  '.csv',
  '.txt',
  IMAGE_ACCEPT,
].join(',')

export const COVER_MAX_MB = VALIDATION_LIMITS.coverImageMb
export const PHOTO_MAX_MB = VALIDATION_LIMITS.supportingImageMb
export const DOCUMENT_MAX_MB = VALIDATION_LIMITS.documentMb
export const MAX_PHOTOS = VALIDATION_LIMITS.maxSupportingImages
export const MAX_DOCUMENTS = VALIDATION_LIMITS.maxDocuments

export const MAX_TARGET = 100_000_000
export const MAX_CHALLENGE_DAYS = 90

function pad(value) {
  return String(value).padStart(2, '0')
}

export function toDateInput(value) {
  if (!value) return ''
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function addDaysInput(days) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return toDateInput(date)
}

export function todayInput() {
  return toDateInput(new Date())
}

export function formatDisplayDate(value) {
  if (!value) return 'Not set'
  const date = new Date(
    String(value).length === 10 ? `${value}T12:00:00` : value,
  )
  if (Number.isNaN(date.getTime())) return 'Not set'
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}

export function emptyForm() {
  return {
    title: '',
    category: '',
    community: '',
    location: '',
    description: '',
    problem: '',
    target: '',
    fundingDeadline: addDaysInput(45),
    contractorAddress: '',
    contractorDescription: '',
    verifierAddresses: '',
    minimumApproval: '70',
    verificationDeadline: addDaysInput(90),
    challengePeriod: '7',
    disputeResolver: '',
    locationDescription: '',
  }
}

export function emptyEvidence() {
  return {
    cover: null,
    photos: [],
    documents: [],
  }
}

export function formFromProject(project) {
  if (!project) return emptyForm()

  return {
    title: project.name || '',
    category: project.category || '',
    community: project.community || '',
    location: project.location || '',
    description: project.description || '',
    problem: project.problem || project.summary || '',
    target: project.target ? String(project.target) : '',
    fundingDeadline: toDateInput(project.deadline),
    contractorAddress:
      project.contractorAddress || project.contractor || '',
    contractorDescription: project.contractorDescription || '',
    verifierAddresses: (project.verifierAddresses || []).join('\n'),
    minimumApproval: String(project.minimumApprovalPercentage ?? 70),
    verificationDeadline: toDateInput(project.verificationDeadline),
    challengePeriod: String(project.challengePeriodDays ?? 7),
    disputeResolver: project.disputeResolver || '',
    locationDescription: project.locationDescription || '',
  }
}

export function evidenceFromProject(project) {
  const evidence = project?.evidence
  return {
    cover: evidence?.cover || null,
    photos: Array.isArray(evidence?.photos) ? evidence.photos : [],
    documents: Array.isArray(evidence?.documents) ? evidence.documents : [],
  }
}

export function getVerifierAddresses(value) {
  return parseAddressList(value)
}

function blank(value) {
  return !String(value ?? '').trim()
}

function isPastDate(value) {
  if (!value) return false
  const date = new Date(`${value}T23:59:59`)
  if (Number.isNaN(date.getTime())) return false
  return date.getTime() < Date.now()
}

function addressError(value, label) {
  if (blank(value)) return `${label} is required.`
  if (!isValidEvmAddress(value)) {
    return `${label} must be a 42-character EVM address starting with 0x.`
  }
  return null
}

export function validateStep(stepId, form, evidence) {
  const errors = {}

  if (stepId === 'information') {
    if (blank(form.title)) errors.title = 'Give the project a clear title.'
    else if (form.title.trim().length < 5) {
      errors.title = 'Use at least 5 characters so the project is identifiable.'
    } else if (form.title.trim().length > 100) {
      errors.title = 'Keep the title under 100 characters.'
    }

    if (!PROJECT_CATEGORIES.includes(form.category)) {
      errors.category = 'Choose the category that best matches the work.'
    }

    if (blank(form.community)) {
      errors.community = 'Name the community or organisation leading the project.'
    } else if (form.community.trim().length > 90) {
      errors.community = 'Keep the community name under 90 characters.'
    }

    if (blank(form.location)) {
      errors.location = 'Add the town, district or region.'
    } else if (form.location.trim().length > 140) {
      errors.location = 'Keep the location under 140 characters.'
    }

    if (blank(form.description)) {
      errors.description = 'Describe what the project will deliver.'
    } else if (form.description.trim().length < 40) {
      errors.description = 'Add at least 40 characters of project detail.'
    } else if (form.description.trim().length > 2400) {
      errors.description = 'Keep the description under 2,400 characters.'
    }

    if (blank(form.problem)) {
      errors.problem = 'Explain the problem this project solves.'
    } else if (form.problem.trim().length < 20) {
      errors.problem = 'Add at least 20 characters describing the problem.'
    } else if (form.problem.trim().length > 1600) {
      errors.problem = 'Keep the problem statement under 1,600 characters.'
    }
  }

  if (stepId === 'funding') {
    const target = Number(form.target)
    if (blank(form.target)) {
      errors.target = 'Enter the funding target in tUSD8.'
    } else if (!Number.isFinite(target) || target <= 0) {
      errors.target = 'The target must be a positive number.'
    } else if (target > MAX_TARGET) {
      errors.target = `Keep the target below ${MAX_TARGET.toLocaleString('en-US')} tUSD8.`
    }

    if (blank(form.fundingDeadline)) {
      errors.fundingDeadline = 'Choose a funding deadline.'
    } else if (isPastDate(form.fundingDeadline)) {
      errors.fundingDeadline = 'The funding deadline must be in the future.'
    }

    const contractorError = addressError(
      form.contractorAddress,
      'Contractor wallet address',
    )
    if (contractorError) errors.contractorAddress = contractorError

    if (blank(form.contractorDescription)) {
      errors.contractorDescription = 'Describe the contractor and scope of work.'
    } else if (form.contractorDescription.trim().length < 15) {
      errors.contractorDescription =
        'Add at least 15 characters describing the contractor.'
    } else if (form.contractorDescription.trim().length > 800) {
      errors.contractorDescription = 'Keep this under 800 characters.'
    }
  }

  if (stepId === 'verification') {
    const verifiers = getVerifierAddresses(form.verifierAddresses)
    if (!verifiers.length) {
      errors.verifierAddresses = 'Add at least one verifier wallet address.'
    } else if (verifiers.length > 25) {
      errors.verifierAddresses = 'Add no more than 25 verifier addresses.'
    } else if (verifiers.some((address) => !isValidEvmAddress(address))) {
      errors.verifierAddresses =
        'Every verifier must be a valid 42-character EVM address.'
    } else {
      const unique = new Set(verifiers.map((address) => address.toLowerCase()))
      if (unique.size !== verifiers.length) {
        errors.verifierAddresses = 'Remove duplicate verifier addresses.'
      }
    }

    const approval = Number(form.minimumApproval)
    if (blank(form.minimumApproval)) {
      errors.minimumApproval = 'Set a minimum approval percentage.'
    } else if (
      !Number.isFinite(approval) ||
      approval < 1 ||
      approval > 100
    ) {
      errors.minimumApproval = 'Approval must be between 1% and 100%.'
    }

    if (blank(form.verificationDeadline)) {
      errors.verificationDeadline = 'Choose a verification deadline.'
    } else if (isPastDate(form.verificationDeadline)) {
      errors.verificationDeadline = 'The verification deadline must be in the future.'
    } else if (
      form.fundingDeadline &&
      form.verificationDeadline <= form.fundingDeadline
    ) {
      errors.verificationDeadline =
        'Verification should close after the funding deadline.'
    }

    const challenge = Number(form.challengePeriod)
    if (blank(form.challengePeriod)) {
      errors.challengePeriod = 'Set a challenge period in days.'
    } else if (
      !Number.isFinite(challenge) ||
      challenge < 1 ||
      challenge > MAX_CHALLENGE_DAYS
    ) {
      errors.challengePeriod = `Choose between 1 and ${MAX_CHALLENGE_DAYS} days.`
    }

    const resolverError = addressError(
      form.disputeResolver,
      'Dispute resolver address',
    )
    if (resolverError) errors.disputeResolver = resolverError
  }

  if (stepId === 'evidence') {
    if (!evidence.cover) {
      errors.cover = 'Upload a cover image for the project.'
    }
    if (blank(form.locationDescription)) {
      errors.locationDescription = 'Describe the project location.'
    } else if (form.locationDescription.trim().length < 15) {
      errors.locationDescription =
        'Add at least 15 characters describing the location.'
    } else if (form.locationDescription.trim().length > 700) {
      errors.locationDescription = 'Keep the location description under 700 characters.'
    }
    if (evidence.photos.length > MAX_PHOTOS) {
      errors.photos = `Keep supporting photographs to ${MAX_PHOTOS} files.`
    }
    if (evidence.documents.length > MAX_DOCUMENTS) {
      errors.documents = `Keep supporting documents to ${MAX_DOCUMENTS} files.`
    }
  }

  return errors
}

export function validateAll(form, evidence) {
  return WIZARD_STEPS.reduce((all, step) => {
    Object.assign(all, validateStep(step.id, form, evidence))
    return all
  }, {})
}

export function firstStepWithErrors(form, evidence) {
  const index = WIZARD_STEPS.findIndex(
    (step) => Object.keys(validateStep(step.id, form, evidence)).length > 0,
  )
  return index === -1 ? WIZARD_STEPS.length - 1 : index
}

export function estimatePublishReadiness(form, evidence) {
  const checks = [
    form.title,
    form.category,
    form.community,
    form.location,
    form.description,
    form.problem,
    form.target,
    form.fundingDeadline,
    form.contractorAddress,
    form.contractorDescription,
    form.verifierAddresses,
    form.minimumApproval,
    form.verificationDeadline,
    form.challengePeriod,
    form.disputeResolver,
    form.locationDescription,
    evidence.cover,
  ]
  const complete = checks.filter(Boolean).length
  return Math.round((complete / checks.length) * 100)
}
