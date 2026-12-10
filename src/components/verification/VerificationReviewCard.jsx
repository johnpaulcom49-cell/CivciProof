import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowUpRight,
  BadgeCheck,
  CalendarClock,
  CheckCircle2,
  Coins,
  ExternalLink,
  Gavel,
  HandCoins,
  Info,
  ShieldCheck,
  ThumbsDown,
  ThumbsUp,
  Timer,
  Undo2,
  Users,
  XCircle,
} from 'lucide-react'
import { Badge, StatusBadge } from '@/components/common/Badge'
import { Button } from '@/components/common/Button'
import { FormField, Input, Textarea } from '@/components/common/FormField'
import { CompletionEvidenceForm } from '@/components/projects/CompletionEvidenceForm'
import { CompletionEvidenceView } from '@/components/projects/CompletionEvidenceView'
import { TransactionProgress } from '@/components/web3/TransactionProgress'
import { useEscrowAction } from '@/hooks/useEscrowAction'
import {
  claimRefund,
  expireVerification,
  raiseDispute,
  readContribution,
  readHasVoted,
  readProjectHeldFunds,
  readVerifierVotes,
  releasePayment,
  resolveDispute,
  voteOnCompletion,
} from '@/services/escrow'
import { explorerTxUrl } from '@/services/chain'
import {
  formatDateTime,
  formatTokenAmount,
  shortenAddress,
} from '@/utils/format'
import { cn } from '@/utils/cn'

const STATE = {
  Funding: 0,
  Funded: 1,
  AwaitingCompletion: 2,
  UnderVerification: 3,
  ChallengePeriod: 4,
  Disputed: 5,
  Completed: 6,
  Refundable: 7,
  Cancelled: 8,
}

function ProgressBar({ approvals, required, rejections, verifierCount }) {
  const percent =
    required > 0 ? Math.min(100, Math.round((approvals / required) * 100)) : 0
  const decided = approvals + rejections
  const remainingVerifiers = Math.max(0, verifierCount - decided)

  return (
    <div>
      <div className="flex items-end justify-between gap-3">
        <p className="text-[0.62rem] text-muted">
          <span className="font-display text-base font-bold text-ink">
            {approvals}
          </span>{' '}
          of {required} approvals required
        </p>
        <p className="text-[0.6rem] text-faint">{percent}%</p>
      </div>
      <div
        className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-muted"
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Verification approval progress"
      >
        <div
          className={cn(
            'h-full rounded-full transition-[width] duration-500',
            percent >= 100
              ? 'bg-success-500'
              : 'bg-gradient-to-r from-brand-700 to-lime-500',
          )}
          style={{ width: `${percent}%` }}
        />
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[0.6rem] text-muted">
        <span>{approvals} approved</span>
        <span>{rejections} rejected</span>
        <span>{remainingVerifiers} not voted</span>
        <span>
          {Math.max(0, required - approvals)} approval
          {required - approvals === 1 ? '' : 's'} still needed
        </span>
      </div>
    </div>
  )
}

function VoteRow({ vote }) {
  return (
    <li className="flex items-start gap-2.5 py-2.5">
      <span
        className={cn(
          'mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border',
          vote.approve
            ? 'border-success-100 bg-success-50 text-success-600'
            : 'border-danger-100 bg-danger-50 text-danger-600',
        )}
      >
        {vote.approve ? (
          <ThumbsUp className="size-3" aria-hidden="true" />
        ) : (
          <ThumbsDown className="size-3" aria-hidden="true" />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[0.66rem] font-semibold text-ink">
          {vote.approve ? 'Approved' : 'Rejected'} by{' '}
          <span className="font-mono">{shortenAddress(vote.verifier, 6, 4)}</span>
        </p>
        {vote.rationale ? (
          <p className="mt-0.5 whitespace-pre-line text-[0.63rem] leading-relaxed text-muted">
            {vote.rationale}
          </p>
        ) : null}
        <div className="mt-1 flex flex-wrap items-center gap-2 text-[0.57rem] text-faint">
          {vote.date ? <span>{formatDateTime(vote.date)}</span> : null}
          {vote.hash ? (
            <a
              href={explorerTxUrl(vote.hash)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-0.5 underline decoration-line-strong underline-offset-2 hover:text-brand-700"
            >
              {shortenAddress(vote.hash, 8, 6)}
              <ExternalLink className="size-2.5" aria-hidden="true" />
            </a>
          ) : null}
        </div>
      </div>
    </li>
  )
}

export function VerificationReviewCard({ project, onChanged }) {
  const action = useEscrowAction({ onChanged })
  const [votes, setVotes] = useState([])
  const [hasVoted, setHasVoted] = useState(false)
  const [contributionRaw, setContributionRaw] = useState(0n)
  const [heldRaw, setHeldRaw] = useState(null)
  const [votesStatus, setVotesStatus] = useState('loading')
  const [rejectReason, setRejectReason] = useState('')
  const [showReject, setShowReject] = useState(false)
  const [disputeReason, setDisputeReason] = useState('')
  const [disputeEvidence, setDisputeEvidence] = useState('')
  const [resolutionURI, setResolutionURI] = useState('')
  const [releaseFunds, setReleaseFunds] = useState(true)
  const [formError, setFormError] = useState('')

  const address = action.wallet.address?.toLowerCase() || ''
  const projectId = project?.contractProjectId
  const state = project?.state

  useEffect(() => {
    let active = true
    if (!projectId) return undefined

    // Votes can only exist once verification has started (state >= 3);
    // awaiting-completion cards skip the event scan entirely.
    if (state !== undefined && state >= STATE.UnderVerification) {
      readVerifierVotes(projectId)
        .then((rows) => {
          if (!active) return
          setVotes(rows)
          setVotesStatus('ready')
        })
        .catch(() => {
          if (!active) return
          setVotes([])
          setVotesStatus('error')
        })
    }
    // Below UnderVerification there are no votes to load: the render path
    // derives an immediately-ready empty record from the state instead of
    // setting state synchronously in this effect.

    // The live held balance only differs from totalRaised after partial
    // refund claims, so only refundable projects need the extra reads.
    if (state === STATE.Refundable) {
      readProjectHeldFunds(projectId)
        .then((amount) => {
          if (active) setHeldRaw(amount)
        })
        .catch(() => {
          if (active) setHeldRaw(null)
        })
    }

    if (address) {
      readHasVoted(projectId, address)
        .then((voted) => {
          if (active) setHasVoted(Boolean(voted))
        })
        .catch(() => {
          if (active) setHasVoted(false)
        })
      readContribution(projectId, address)
        .then((amount) => {
          if (active) setContributionRaw(BigInt(amount))
        })
        .catch(() => {
          if (active) setContributionRaw(0n)
        })
    }

    return () => {
      active = false
    }
  }, [
    projectId,
    address,
    state,
    project?.approvalCount,
    project?.rejectionCount,
    project?.totalRaised,
  ])

  const roles = useMemo(() => {
    const verifiers = (project?.verifierAddresses || []).map((item) =>
      item.toLowerCase(),
    )
    return {
      creator: Boolean(address && project?.creator?.toLowerCase() === address),
      contractor: Boolean(
        address && project?.contractor?.toLowerCase() === address,
      ),
      resolver: Boolean(
        address && project?.disputeResolver?.toLowerCase() === address,
      ),
      verifier: Boolean(address && verifiers.includes(address)),
      contributor: contributionRaw > 0n,
    }
  }, [address, project, contributionRaw])

  const held = (() => {
    if (state === STATE.Completed) return 0n
    if (state === STATE.Refundable) return heldRaw ?? project?.raisedRaw ?? 0n
    return project?.raisedRaw ?? 0n
  })()

  const isOpen = [STATE.AwaitingCompletion, STATE.UnderVerification].includes(
    state,
  )
  const canDispute =
    state === STATE.ChallengePeriod &&
    (roles.creator || roles.contractor || roles.verifier || roles.contributor)

  const submitRejection = async (event) => {
    event.preventDefault()
    const reason = rejectReason.trim()
    if (reason.length < 5) {
      setFormError('Add a short reason for rejecting the completed work.')
      return
    }
    setFormError('')
    const result = await action.run(
      ({ provider, onStatus }) =>
        voteOnCompletion({
          provider,
          contractProjectId: projectId,
          approve: false,
          rationaleURI: reason,
          onStatus,
        }),
      {
        title: 'Rejection recorded',
        description: 'The rejection reason was written to the contract.',
        successDescription:
          'The contract recorded your rejection and updated the verification counts.',
      },
    )
    if (result) {
      setRejectReason('')
      setShowReject(false)
    }
  }

  const submitDispute = async (event) => {
    event.preventDefault()
    const reason = disputeReason.trim()
    if (reason.length < 10) {
      setFormError('Describe the dispute in at least 10 characters.')
      return
    }
    setFormError('')
    const result = await action.run(
      ({ provider, onStatus }) =>
        raiseDispute({
          provider,
          contractProjectId: projectId,
          reason,
          evidenceURI: disputeEvidence.trim(),
          onStatus,
        }),
      {
        title: 'Dispute raised',
        description: 'Payment release is paused until the resolver decides.',
        successDescription:
          'The dispute is recorded on-chain. The named resolver must now decide the outcome.',
      },
    )
    if (result) {
      setDisputeReason('')
      setDisputeEvidence('')
    }
  }

  const submitResolution = async (event) => {
    event.preventDefault()
    if (!resolutionURI.trim()) {
      setFormError('Add a resolution reference before resolving the dispute.')
      return
    }
    setFormError('')
    const result = await action.run(
      ({ provider, onStatus }) =>
        resolveDispute({
          provider,
          contractProjectId: projectId,
          releaseFunds,
          resolutionURI: resolutionURI.trim(),
          onStatus,
        }),
      {
        title: 'Dispute resolved',
        description: releaseFunds
          ? 'The contract released the escrow to the contractor.'
          : 'Contributors can now claim refunds.',
        successDescription: releaseFunds
          ? 'The dispute is resolved and the contractor was paid from escrow.'
          : 'The dispute is resolved and the refund window is open.',
      },
    )
    if (result) setResolutionURI('')
  }

  return (
    <article className="overflow-hidden rounded-3xl border border-line bg-surface shadow-soft">
      <div className="border-b border-line bg-surface-raised/70 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <StatusBadge status={project.status} size="xs">
                {project.stateLabel}
              </StatusBadge>
              <Badge variant="lime" size="xs">
                Project #{project.contractProjectId}
              </Badge>
              {state === STATE.Disputed ? (
                <Badge variant="danger" size="xs" dot>
                  Release paused
                </Badge>
              ) : null}
            </div>
            <h3 className="mt-1.5 truncate font-display text-lg font-bold tracking-[-0.03em] text-ink">
              {project.name}
            </h3>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[0.62rem] text-muted">
              <span>{project.community || 'Community project'}</span>
              {project.location ? <span>{project.location}</span> : null}
              {project.category ? <span>{project.category}</span> : null}
            </p>
          </div>
          <Link
            to={`/projects/${project.id}#verification-review`}
            className="inline-flex items-center gap-1 text-[0.66rem] font-semibold text-brand-700 hover:text-brand-600"
          >
            Full project
            <ArrowUpRight className="size-3" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-line bg-surface p-2.5">
            <p className="text-[0.55rem] font-semibold uppercase tracking-[0.12em] text-faint">
              Funds held
            </p>
            <p className="mt-0.5 font-display text-sm font-bold text-ink">
              {formatTokenAmount(held, { maximumFractionDigits: 6 })} tUSD8
            </p>
          </div>
          <div className="rounded-xl border border-line bg-surface p-2.5">
            <p className="text-[0.55rem] font-semibold uppercase tracking-[0.12em] text-faint">
              Verification deadline
            </p>
            <p className="mt-0.5 text-[0.68rem] font-semibold text-ink">
              {project.verificationDeadline
                ? formatDateTime(project.verificationDeadline)
                : 'Not set'}
            </p>
          </div>
          <div className="rounded-xl border border-line bg-surface p-2.5">
            <p className="text-[0.55rem] font-semibold uppercase tracking-[0.12em] text-faint">
              Approval threshold
            </p>
            <p className="mt-0.5 text-[0.68rem] font-semibold text-ink">
              {project.minimumApprovalPercentage}% ·{' '}
              {project.requiredApprovals} vote
              {project.requiredApprovals === 1 ? '' : 's'}
            </p>
          </div>
          <div className="rounded-xl border border-line bg-surface p-2.5">
            <p className="text-[0.55rem] font-semibold uppercase tracking-[0.12em] text-faint">
              Resolver
            </p>
            <p className="mt-0.5 font-mono text-[0.63rem] font-semibold text-ink">
              {shortenAddress(project.disputeResolver, 6, 4)}
            </p>
          </div>
        </div>

        <div className="mt-3">
          <ProgressBar
            approvals={project.approvalCount}
            required={project.requiredApprovals}
            rejections={project.rejectionCount}
            verifierCount={project.verifierCount}
          />
        </div>
      </div>

      <div className="grid gap-4 p-4 sm:p-5 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-3">
          <CompletionEvidenceView project={project} />

          <div className="rounded-2xl border border-line bg-surface p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[0.62rem] font-bold uppercase tracking-[0.12em] text-faint">
                Verification record
              </p>
              <Badge variant="neutral" size="xs">
                {votes.length} vote{votes.length === 1 ? '' : 's'}
              </Badge>
            </div>
            {votesStatus === 'loading' &&
            state !== undefined &&
            state >= STATE.UnderVerification ? (
              <div className="mt-2 h-14 animate-pulse rounded-lg bg-surface-raised" />
            ) : votes.length ? (
              <ul className="mt-1 divide-y divide-line">
                {votes.map((vote) => (
                  <VoteRow key={vote.id} vote={vote} />
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-[0.64rem] text-muted">
                No verifier votes have been recorded yet.
              </p>
            )}
          </div>
        </div>

        <div className="space-y-3">
          {state === STATE.AwaitingCompletion && roles.contractor ? (
            <CompletionEvidenceForm
              project={project}
              onSubmitted={onChanged}
            />
          ) : null}

          {state === STATE.AwaitingCompletion && !roles.contractor ? (
            <div className="rounded-2xl border border-dashed border-line-strong bg-surface-raised p-4">
              <Timer className="size-4 text-faint" aria-hidden="true" />
              <p className="mt-2 text-[0.7rem] font-semibold text-ink">
                Waiting for the contractor
              </p>
              <p className="mt-1 text-[0.63rem] leading-relaxed text-muted">
                The contractor has not submitted completion evidence yet.
                Verifiers cannot vote until a submission is recorded.
              </p>
            </div>
          ) : null}

          {state === STATE.UnderVerification ? (
            roles.verifier ? (
              hasVoted ? (
                <div className="rounded-2xl border border-success-100 bg-success-50 p-4">
                  <CheckCircle2 className="size-4 text-success-600" aria-hidden="true" />
                  <p className="mt-2 text-[0.7rem] font-semibold text-success-600">
                    Your vote is on-chain
                  </p>
                  <p className="mt-1 text-[0.63rem] leading-relaxed text-muted">
                    Each verifier wallet can vote once per project. The contract
                    rejects duplicate votes.
                  </p>
                </div>
              ) : (
                <div className="rounded-2xl border border-brand-100 bg-mint/35 p-4">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="size-4 text-brand-700" aria-hidden="true" />
                    <p className="text-[0.72rem] font-semibold text-ink">
                      Registered verifier
                    </p>
                  </div>
                  <p className="mt-1 text-[0.63rem] leading-relaxed text-muted">
                    Inspect the evidence above, then approve or reject the
                    completed work. Your wallet will sign the contract call.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      loading={action.busy}
                      onClick={() =>
                        action.run(
                          ({ provider, onStatus }) =>
                            voteOnCompletion({
                              provider,
                              contractProjectId: projectId,
                              approve: true,
                              rationaleURI: 'Approved completion evidence',
                              onStatus,
                            }),
                          {
                            title: 'Approval recorded',
                            description:
                              'The contract recorded your approval and updated the count.',
                          },
                        )
                      }
                    >
                      <ThumbsUp className="size-3.5" aria-hidden="true" />
                      Approve work
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-danger-600 hover:bg-danger-50"
                      onClick={() => setShowReject((value) => !value)}
                    >
                      <ThumbsDown className="size-3.5" aria-hidden="true" />
                      Reject work
                    </Button>
                  </div>

                  {showReject ? (
                    <form className="mt-3 space-y-2" onSubmit={submitRejection}>
                      <FormField
                        label="Reason for rejection"
                        hint="This reason is written to the contract event log."
                      >
                        {({ id, ...aria }) => (
                          <Textarea
                            id={id}
                            {...aria}
                            rows={3}
                            maxLength={900}
                            value={rejectReason}
                            onChange={(event) =>
                              setRejectReason(event.target.value)
                            }
                            placeholder="What is incomplete or inconsistent with the agreed conditions?"
                          />
                        )}
                      </FormField>
                      <Button type="submit" size="sm" loading={action.busy}>
                        Submit rejection
                      </Button>
                    </form>
                  ) : null}
                </div>
              )
            ) : (
              <div className="rounded-2xl border border-line bg-surface-raised p-4">
                <Info className="size-4 text-faint" aria-hidden="true" />
                <p className="mt-2 text-[0.7rem] font-semibold text-ink">
                  Read-only reviewer view
                </p>
                <p className="mt-1 text-[0.63rem] leading-relaxed text-muted">
                  Only wallets registered as verifiers for this project see the
                  voting controls. The record above is public.
                </p>
              </div>
            )
          ) : null}

          {isOpen && !roles.contractor ? (
            <button
              type="button"
              onClick={() =>
                action.run(
                  ({ provider, onStatus }) =>
                    expireVerification({
                      provider,
                      contractProjectId: projectId,
                      onStatus,
                    }),
                  {
                    title: 'Verification expired',
                    description:
                      'The contract moved the project to refunds because verification did not finish in time.',
                  },
                )
              }
              disabled={action.busy}
              className="flex w-full items-start gap-2 rounded-2xl border border-warning-100 bg-warning-50 p-3 text-left text-[0.63rem] leading-relaxed text-warning-600 transition hover:border-warning-200 disabled:opacity-60"
            >
              <CalendarClock className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              <span>
                <span className="block font-semibold">
                  Verification deadline passed?
                </span>
                Anyone can expire an unfinished verification after the deadline
                to open refunds. The contract rejects early attempts.
              </span>
            </button>
          ) : null}

          {state === STATE.ChallengePeriod ? (
            <>
              <div className="rounded-2xl border border-brand-100 bg-mint/35 p-4">
                <p className="text-[0.7rem] font-semibold text-ink">
                  Challenge period active
                </p>
                <p className="mt-1 text-[0.63rem] leading-relaxed text-muted">
                  {project.challengeEndsAt
                    ? `Payment can be released after ${formatDateTime(project.challengeEndsAt)}. A valid dispute pauses release.`
                    : 'Payment can be released after the challenge period. A valid dispute pauses release.'}
                </p>
                <Button
                  size="sm"
                  className="mt-3"
                  loading={action.busy}
                  onClick={() =>
                    action.run(
                      ({ provider, onStatus }) =>
                        releasePayment({
                          provider,
                          contractProjectId: projectId,
                          onStatus,
                        }),
                      {
                        title: 'Escrow released',
                        description:
                          'The contractor received the escrowed tUSD8 after the challenge period.',
                      },
                    )
                  }
                >
                  <HandCoins className="size-3.5" aria-hidden="true" />
                  Release payment
                </Button>
              </div>

              {canDispute ? (
                <form
                  className="rounded-2xl border border-warning-100 bg-warning-50 p-4"
                  onSubmit={submitDispute}
                >
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="size-4 text-warning-600" aria-hidden="true" />
                    <p className="text-[0.7rem] font-semibold text-ink">
                      Raise a dispute
                    </p>
                  </div>
                  <p className="mt-1 text-[0.63rem] leading-relaxed text-muted">
                    Eligible stakeholders can pause release and send the project
                    to the named resolver.
                  </p>
                  <div className="mt-3 space-y-2">
                    <Textarea
                      rows={2}
                      maxLength={700}
                      value={disputeReason}
                      onChange={(event) =>
                        setDisputeReason(event.target.value)
                      }
                      placeholder="Why should release be paused?"
                      aria-label="Dispute reason"
                    />
                    <Input
                      value={disputeEvidence}
                      onChange={(event) =>
                        setDisputeEvidence(event.target.value)
                      }
                      placeholder="Supporting evidence URI (optional)"
                      aria-label="Dispute evidence URI"
                    />
                    <Button
                      type="submit"
                      variant="outline"
                      size="sm"
                      loading={action.busy}
                    >
                      <Gavel className="size-3.5" aria-hidden="true" />
                      Submit dispute
                    </Button>
                  </div>
                </form>
              ) : null}
            </>
          ) : null}

          {state === STATE.Disputed ? (
            <div className="rounded-2xl border border-danger-100 bg-danger-50 p-4">
              <div className="flex items-center gap-2">
                <Gavel className="size-4 text-danger-600" aria-hidden="true" />
                <p className="text-[0.7rem] font-semibold text-danger-600">
                  Release paused by dispute
                </p>
              </div>
              <dl className="mt-2 space-y-2 text-[0.64rem]">
                <div>
                  <dt className="text-faint">Reason</dt>
                  <dd className="mt-0.5 whitespace-pre-line text-ink-soft">
                    {project.disputeReason || 'No reason recorded.'}
                  </dd>
                </div>
                {project.disputeEvidence ? (
                  <div>
                    <dt className="text-faint">Supporting evidence</dt>
                    <dd className="mt-0.5 break-all font-mono text-[0.6rem] text-brand-700">
                      {project.disputeEvidence}
                    </dd>
                  </div>
                ) : null}
                <div>
                  <dt className="text-faint">Funds held</dt>
                  <dd className="mt-0.5 font-semibold text-ink">
                    {formatTokenAmount(held, { maximumFractionDigits: 6 })}{' '}
                    tUSD8
                  </dd>
                </div>
                <div>
                  <dt className="text-faint">Assigned resolver</dt>
                  <dd className="mt-0.5 font-mono text-[0.62rem] text-ink-soft">
                    {project.disputeResolver}
                  </dd>
                </div>
              </dl>

              {roles.resolver ? (
                <form className="mt-3 space-y-2" onSubmit={submitResolution}>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant={releaseFunds ? 'primary' : 'outline'}
                      onClick={() => setReleaseFunds(true)}
                    >
                      Release to contractor
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={!releaseFunds ? 'primary' : 'outline'}
                      onClick={() => setReleaseFunds(false)}
                    >
                      Open refunds
                    </Button>
                  </div>
                  <Input
                    value={resolutionURI}
                    onChange={(event) => setResolutionURI(event.target.value)}
                    placeholder="Resolution reference or evidence URI"
                    aria-label="Resolution reference"
                  />
                  <Button type="submit" size="sm" loading={action.busy}>
                    Submit resolution
                  </Button>
                </form>
              ) : (
                <p className="mt-3 flex items-start gap-1.5 text-[0.62rem] leading-relaxed text-muted">
                  <Info className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
                  Only the named resolver can release or refund this escrow.
                </p>
              )}
            </div>
          ) : null}

          {state === STATE.Completed ? (
            <div className="rounded-2xl border border-success-100 bg-success-50 p-4">
              <BadgeCheck className="size-4 text-success-600" aria-hidden="true" />
              <p className="mt-2 text-[0.7rem] font-semibold text-success-600">
                Payment released
              </p>
              <p className="mt-1 text-[0.63rem] leading-relaxed text-muted">
                The contract transferred the escrow balance to the contractor.
                The full transaction trail is on the project page.
              </p>
            </div>
          ) : null}

          {state === STATE.Refundable ? (
            <div className="rounded-2xl border border-warning-100 bg-warning-50 p-4">
              <Undo2 className="size-4 text-warning-600" aria-hidden="true" />
              <p className="mt-2 text-[0.7rem] font-semibold text-warning-600">
                Refunds are open
              </p>
              <p className="mt-1 text-[0.63rem] leading-relaxed text-muted">
                Contributions are refundable to the wallets that made them. A
                contributor claims their own recorded amount from the contract.
              </p>
              {roles.contributor ? (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    loading={action.busy}
                    onClick={() =>
                      action.run(
                        ({ provider, onStatus }) =>
                          claimRefund({
                            provider,
                            contractProjectId: projectId,
                            onStatus,
                          }),
                        {
                          title: 'Refund claimed',
                          description:
                            'The contract transferred your recorded contribution and zeroed it against a second claim.',
                        },
                      )
                    }
                  >
                    <Undo2 className="size-3.5" aria-hidden="true" />
                    Claim {formatTokenAmount(contributionRaw, {
                      maximumFractionDigits: 6,
                    })}{' '}
                    tUSD8 refund
                  </Button>
                  <Link
                    to="/refunds"
                    className="inline-flex items-center gap-1 text-[0.66rem] font-semibold text-brand-700 hover:text-brand-600"
                  >
                    Refund center
                    <ArrowUpRight className="size-3" aria-hidden="true" />
                  </Link>
                </div>
              ) : (
                <Link
                  to="/refunds"
                  className="mt-2 inline-flex items-center gap-1 text-[0.66rem] font-semibold text-brand-700 hover:text-brand-600"
                >
                  Open refund center
                  <ArrowUpRight className="size-3" aria-hidden="true" />
                </Link>
              )}
            </div>
          ) : null}

          {!roles.verifier && !roles.contractor && !roles.resolver ? (
            <div className="rounded-2xl border border-line bg-surface-raised p-4">
              <WalletNote project={project} contributionRaw={contributionRaw} />
            </div>
          ) : null}
        </div>
      </div>

      {formError ? (
        <p className="mx-4 mb-4 rounded-lg border border-danger-100 bg-danger-50 px-3 py-2 text-[0.64rem] leading-relaxed text-danger-600 sm:mx-5">
          {formError}
        </p>
      ) : null}

      <div className="border-t border-line px-4 pb-4 sm:px-5">
        <TransactionProgress
          status={action.txStatus}
          hash={action.txHash}
          error={action.error}
        />
      </div>
    </article>
  )
}

function WalletNote({ project, contributionRaw }) {
  return (
    <div>
      <p className="text-[0.65rem] font-semibold text-ink">
        Your role on this project
      </p>
      <ul className="mt-1.5 space-y-1 text-[0.62rem] leading-relaxed text-muted">
        <li className="flex items-center gap-1.5">
          <Users className="size-3 text-faint" aria-hidden="true" />
          Creator {shortenAddress(project.creator, 6, 4)}
        </li>
        <li className="flex items-center gap-1.5">
          <Coins className="size-3 text-faint" aria-hidden="true" />
          Contractor {shortenAddress(project.contractor, 6, 4)}
        </li>
        <li className="flex items-center gap-1.5">
          <XCircle className="size-3 text-faint" aria-hidden="true" />
          Contributor{' '}
          {contributionRaw > 0n
            ? `${formatTokenAmount(contributionRaw, {
                maximumFractionDigits: 6,
              })} tUSD8`
            : 'not a contributor'}
        </li>
      </ul>
      <p className="mt-2 text-[0.6rem] leading-relaxed text-faint">
        Connect the creator, contractor, verifier or resolver wallet to see the
        matching contract actions.
      </p>
    </div>
  )
}

export default VerificationReviewCard
