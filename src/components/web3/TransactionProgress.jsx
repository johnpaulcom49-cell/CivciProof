import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  ExternalLink,
  LoaderCircle,
  Wallet,
} from 'lucide-react'
import { CopyButton } from '@/components/common/CopyButton'
import { explorerTxUrl } from '@/services/chain'
import { shortenAddress } from '@/utils/format'
import { cn } from '@/utils/cn'

const stages = [
  {
    key: 'wallet',
    label: 'Waiting for wallet',
    detail: 'Review and approve the request in your wallet.',
    icon: Wallet,
  },
  {
    key: 'pending',
    label: 'Transaction pending',
    detail: 'The transaction was broadcast and is waiting for a receipt.',
    icon: Clock3,
  },
  {
    key: 'confirmed',
    label: 'Transaction confirmed',
    detail: 'The receipt confirms the contract state changed.',
    icon: CheckCircle2,
  },
]

const stageOrder = { idle: -1, wallet: 0, pending: 1, confirmed: 2, failed: 1 }

export function TransactionProgress({
  status = 'idle',
  hash,
  error,
  className,
}) {
  if (status === 'idle') return null

  const current = stageOrder[status] ?? 0

  return (
    <div
      className={cn(
        'mt-3 rounded-2xl border border-line bg-surface p-3.5',
        className,
      )}
      aria-live="polite"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-[0.68rem] font-semibold text-ink">
          {status === 'failed' ? 'Transaction not completed' : 'Transaction progress'}
        </p>
        {hash ? (
          <span className="inline-flex items-center gap-1.5 font-mono text-[0.62rem] text-muted">
            {shortenAddress(hash, 8, 6)}
            <CopyButton
              value={hash}
              iconOnly
              size="xs"
              label="Copy transaction hash"
              className="text-faint"
            />
          </span>
        ) : null}
      </div>

      <ol className="mt-3 space-y-2">
        {stages.map((stage, index) => {
          const Icon = stage.icon
          const done = current > index || status === 'confirmed'
          const active =
            current === index && status !== 'confirmed' && status !== 'failed'
          return (
            <li key={stage.key} className="flex items-start gap-2.5">
              <span
                className={cn(
                  'mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border',
                  done
                    ? 'border-brand-200 bg-mint text-brand-700'
                    : active
                      ? 'border-warning-100 bg-warning-50 text-warning-600'
                      : 'border-line bg-surface text-faint',
                )}
              >
                {active ? (
                  <LoaderCircle className="size-3 animate-spin" aria-hidden="true" />
                ) : (
                  <Icon className="size-3" aria-hidden="true" />
                )}
              </span>
              <span>
                <span
                  className={cn(
                    'block text-[0.66rem] font-semibold',
                    done || active ? 'text-ink' : 'text-faint',
                  )}
                >
                  {stage.label}
                </span>
                <span className="block text-[0.6rem] leading-relaxed text-muted">
                  {stage.detail}
                </span>
              </span>
            </li>
          )
        })}
      </ol>

      {hash ? (
        <a
          href={explorerTxUrl(hash)}
          target="_blank"
          rel="noreferrer"
          className="mt-2.5 inline-flex items-center gap-1 text-[0.64rem] font-semibold text-brand-700 hover:text-brand-600"
        >
          View on QDay explorer
          <ExternalLink className="size-3" aria-hidden="true" />
        </a>
      ) : null}

      {status === 'failed' && error ? (
        <p className="mt-2.5 flex items-start gap-1.5 rounded-lg border border-danger-100 bg-danger-50 p-2.5 text-[0.64rem] leading-relaxed text-danger-600">
          <AlertTriangle className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
          {error}
        </p>
      ) : null}
    </div>
  )
}

export default TransactionProgress
