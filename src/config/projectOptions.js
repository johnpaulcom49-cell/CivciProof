/**
 * Shared project vocabulary. Keeping categories and lifecycle states in one
 * place means the creation wizard, cards, filters and detail page cannot drift
 * apart as the on-chain integration is added later.
 */

export const PROJECT_CATEGORIES = [
  'Water and Sanitation',
  'Electricity',
  'Roads and Transportation',
  'Healthcare Infrastructure',
  'Education Infrastructure',
  'Community Facilities',
  'Other',
]

export const FUNDING_STATUSES = [
  {
    value: 'draft',
    label: 'Draft',
    variant: 'neutral',
    dotClassName: 'bg-faint',
    barClassName: 'bg-line-strong',
    description:
      'Saved locally. No contract call has been sent, so this project is not on-chain.',
  },
  {
    value: 'funding',
    label: 'Funding',
    variant: 'funding',
    dotClassName: 'bg-brand-500',
    barClassName:
      'bg-gradient-to-r from-brand-700 via-brand-500 to-lime-400',
    description:
      'The funding window is open and contributors can send tUSD8 to escrow.',
  },
  {
    value: 'funded',
    label: 'Successfully Funded',
    variant: 'success',
    dotClassName: 'bg-success-500',
    barClassName: 'bg-brand-500',
    description:
      'The funding target was reached. Escrow now waits for the work and verification milestones.',
  },
  {
    value: 'funding_failed',
    label: 'Funding Failed',
    variant: 'danger',
    dotClassName: 'bg-danger-500',
    barClassName: 'bg-danger-500',
    description:
      'The deadline passed below target. Contributions become refundable according to the contract.',
  },
  {
    value: 'awaiting_completion',
    label: 'Awaiting Completion',
    variant: 'pending',
    dotClassName: 'bg-warning-500',
    barClassName: 'bg-warning-500',
    description:
      'Funds are held in escrow while the contractor completes the agreed work.',
  },
  {
    value: 'verification',
    label: 'Under Verification',
    variant: 'verification',
    dotClassName: 'bg-info-500',
    barClassName: 'bg-info-500',
    description:
      'Evidence is under community review. Authorized verifiers can approve or reject.',
  },
  {
    value: 'challenge_period',
    label: 'Challenge Period',
    variant: 'pending',
    dotClassName: 'bg-warning-500',
    barClassName: 'bg-warning-500',
    description:
      'The verifier threshold was met. Funds remain in escrow until the challenge period ends.',
  },
  {
    value: 'disputed',
    label: 'Disputed',
    variant: 'dispute',
    dotClassName: 'bg-danger-500',
    barClassName: 'bg-danger-500',
    description:
      'A challenge is active. The named dispute resolver must decide the outcome.',
  },
  {
    value: 'completed',
    label: 'Completed',
    variant: 'completed',
    dotClassName: 'bg-success-500',
    barClassName: 'bg-success-500',
    description:
      'Verification passed and the escrow release was completed.',
  },
  {
    value: 'refund_available',
    label: 'Refund Available',
    variant: 'warning',
    dotClassName: 'bg-warning-500',
    barClassName: 'bg-warning-500',
    description:
      'Contributors can claim a refund from the contract for this project.',
  },
  {
    value: 'cancelled',
    label: 'Cancelled',
    variant: 'neutral',
    dotClassName: 'bg-faint',
    barClassName: 'bg-line-strong',
    description:
      'The creator cancelled the project before any contributions were received.',
  },
]

export const FUNDING_STATUS_MAP = FUNDING_STATUSES.reduce(
  (map, status) => {
    map[status.value] = status
    return map
  },
  {},
)

export function getFundingStatusMeta(value) {
  return (
    FUNDING_STATUS_MAP[value] ||
    FUNDING_STATUS_MAP[
      {
        dispute: 'disputed',
        verification: 'verification',
        success: 'completed',
      }[value]
    ] ||
    FUNDING_STATUS_MAP.draft
  )
}

export const VALIDATION_LIMITS = {
  coverImageMb: 4,
  supportingImageMb: 5,
  documentMb: 10,
  maxSupportingImages: 6,
  maxDocuments: 5,
}
