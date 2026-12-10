import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Gavel,
  Info,
  Undo2,
} from 'lucide-react'
import { Badge } from '@/components/common/Badge'
import { formatTokenAmount, shortenAddress } from '@/utils/format'

const STATE = {
  Disputed: 5,
  Completed: 6,
  Refundable: 7,
}

export function DisputeSummary({ project, heldRaw }) {
  if (!project) return null

  const hasDispute =
    project.state === STATE.Disputed ||
    Boolean(project.disputeReason) ||
    Boolean(project.resolutionURI)
  if (!hasDispute) return null

  const outcome =
    project.state === STATE.Completed
      ? {
          label: 'Resolved — payment released',
          tone: 'success',
          text: 'The dispute was resolved in favour of the contractor and the escrow was released.',
        }
      : project.state === STATE.Refundable
        ? {
            label: 'Resolved — refunds opened',
            tone: 'warning',
            text: 'The dispute was resolved against completion. Contributors can claim their recorded contributions.',
          }
        : {
            label: 'Unresolved — release paused',
            tone: 'danger',
            text: 'Payment cannot be released while this dispute is active. The named resolver must decide the outcome.',
          }

  const toneStyles = {
    success: 'border-success-100 bg-success-50 text-success-600',
    warning: 'border-warning-100 bg-warning-50 text-warning-600',
    danger: 'border-danger-100 bg-danger-50 text-danger-600',
  }

  return (
    <div className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-lg bg-danger-50 text-danger-600">
            <Gavel className="size-4" aria-hidden="true" />
          </span>
          <div>
            <p className="type-eyebrow text-faint">Dispute record</p>
            <h3 className="mt-0.5 text-sm font-semibold text-ink">
              Challenge and resolution
            </h3>
          </div>
        </div>
        <Badge
          variant={outcome.tone === 'danger' ? 'danger' : outcome.tone}
          size="xs"
          dot
        >
          {outcome.label}
        </Badge>
      </div>

      <div className={`mt-3 rounded-xl border p-3 text-[0.64rem] leading-relaxed ${toneStyles[outcome.tone]}`}>
        <p className="flex items-start gap-1.5">
          {outcome.tone === 'success' ? (
            <CheckCircle2 className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
          ) : outcome.tone === 'warning' ? (
            <Undo2 className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
          ) : (
            <AlertTriangle className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
          )}
          {outcome.text}
        </p>
      </div>

      <dl className="mt-3 grid gap-2.5 sm:grid-cols-2">
        <div>
          <dt className="text-[0.58rem] font-semibold uppercase tracking-[0.1em] text-faint">
            Dispute reason
          </dt>
          <dd className="mt-0.5 whitespace-pre-line text-[0.66rem] leading-relaxed text-ink-soft">
            {project.disputeReason || 'No reason recorded.'}
          </dd>
        </div>
        <div>
          <dt className="text-[0.58rem] font-semibold uppercase tracking-[0.1em] text-faint">
            Supporting evidence
          </dt>
          <dd className="mt-0.5 break-all text-[0.62rem] text-ink-soft">
            {project.disputeEvidence || 'No separate evidence URI recorded.'}
          </dd>
        </div>
        <div>
          <dt className="text-[0.58rem] font-semibold uppercase tracking-[0.1em] text-faint">
            Funds held in escrow
          </dt>
          <dd className="mt-0.5 text-[0.66rem] font-semibold text-ink">
            {heldRaw === null || heldRaw === undefined
              ? `${formatTokenAmount(project.raised, {
                  maximumFractionDigits: 6,
                })} tUSD8`
              : `${formatTokenAmount(heldRaw, {
                  maximumFractionDigits: 6,
                })} tUSD8`}
          </dd>
        </div>
        <div>
          <dt className="text-[0.58rem] font-semibold uppercase tracking-[0.1em] text-faint">
            Assigned resolver
          </dt>
          <dd className="mt-0.5 font-mono text-[0.62rem] text-ink-soft">
            {project.disputeResolver}
          </dd>
        </div>
        {project.resolutionURI ? (
          <div className="sm:col-span-2">
            <dt className="text-[0.58rem] font-semibold uppercase tracking-[0.1em] text-faint">
              Resolution reference
            </dt>
            <dd className="mt-0.5 break-all text-[0.62rem] text-brand-700">
              {project.resolutionURI}
            </dd>
          </div>
        ) : null}
      </dl>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-start gap-1.5 text-[0.6rem] leading-relaxed text-muted">
          <Info className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
          Resolver {shortenAddress(project.disputeResolver, 6, 4)} is fixed when
          the project is created and cannot be changed.
        </p>
        <Link
          to="/verification"
          className="inline-flex items-center gap-1 text-[0.64rem] font-semibold text-brand-700 hover:text-brand-600"
        >
          Open verification centre
          <ArrowUpRight className="size-3" aria-hidden="true" />
        </Link>
      </div>
    </div>
  )
}

export default DisputeSummary
