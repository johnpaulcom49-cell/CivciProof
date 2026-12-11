/**
 * Mapping from backend (PostgreSQL) project records to the shape the
 * existing project UI components expect. Kept in its own module so both
 * Discover and ProjectDetails can share it without exporting non-components
 * from page files.
 */
const BACKEND_STATUS_MAP = {
  DRAFT: 'draft',
  FUNDING: 'funding',
  FUNDED: 'funded',
  AWAITING_COMPLETION: 'awaiting_completion',
  UNDER_VERIFICATION: 'verification',
  CHALLENGE_PERIOD: 'challenge_period',
  DISPUTED: 'disputed',
  COMPLETED: 'completed',
  REFUNDABLE: 'refund_available',
  CANCELLED: 'cancelled',
  ARCHIVED: 'cancelled',
}

export function mapApiProject(project) {
  return {
    id: project.slug || project.id,
    backendId: project.id,
    backendProjectId: project.id,
    name: project.title,
    summary: String(project.description || '').slice(0, 180),
    description: project.description || '',
    community: project.communityName || '',
    location: project.location || '',
    category: project.category || 'Other',
    image: project.coverImage || project.images?.[0]?.imageUrl || null,
    imageAlt: `Cover image for ${project.title}`,
    target: Number(project.fundingTarget ?? project.fundingTargetBaseUnits ?? 0),
    raised: Number(project.amountRaised ?? project.amountRaisedBaseUnits ?? 0),
    contributors: project.contributorCount ?? 0,
    deadline: project.fundingDeadline || null,
    status: BACKEND_STATUS_MAP[project.status] || 'draft',
    stateLabel: project.status,
    contractor: project.contractorWallet || '',
    contractorAddress: project.contractorWallet || '',
    contractorDescription: project.contractorDescription || '',
    creator: project.creator?.walletAddress || '',
    creatorId: project.creatorId || null,
    verifierAddresses: project.verifiers?.map((v) => v.walletAddress) || [],
    verifierCount: project.verifiers?.length || 0,
    minimumApprovalPercentage: (Number(project.approvalThreshold) || 6000) / 100,
    verificationDeadline: project.verificationDeadline || null,
    challengePeriodDays: project.challengePeriod
      ? Math.round(Number(project.challengePeriod) / 86400)
      : 0,
    disputeResolver: project.disputeResolverWallet || '',
    contractProjectId: project.contractProjectId ?? null,
    transactionHash: project.transactionHash || null,
    verification: [],
    evidence: { photos: [], documents: [] },
    isDemo: false,
    isLocalDraft: false,
    isOnChain: false,
    isBackend: true,
  }
}
