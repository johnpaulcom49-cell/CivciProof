import { Link } from 'react-router-dom'
import { ArrowUpRight, ReceiptText } from 'lucide-react'
import { Badge } from '@/components/common/Badge'
import { buttonStyles } from '@/components/common/Button'
import { demoTransactions } from '@/data/demoProjects'
import { formatInteger } from '@/utils/format'

const statusStyles = {
  'In escrow': 'border-brand-200 bg-mint text-brand-800',
  'Awaiting release': 'border-info-100 bg-info-50 text-info-600',
  Completed: 'border-success-100 bg-success-50 text-success-600',
  Recorded: 'border-line bg-surface-muted text-ink-soft',
}

export function TransactionActivity({ className }) {
  return (
    <section
      className={`rounded-3xl border border-line bg-surface shadow-soft ${className || ''}`}
      aria-labelledby="recent-transactions-heading"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line p-5 sm:p-6">
        <div>
          <div className="flex items-center gap-2">
            <p className="type-eyebrow text-faint">Wallet activity</p>
            <Badge variant="lime" size="xs">
              Demo
            </Badge>
          </div>
          <h2
            id="recent-transactions-heading"
            className="mt-1.5 font-display text-xl font-bold tracking-[-0.03em] text-ink"
          >
            Recent transaction activity
          </h2>
          <p className="mt-1 text-xs text-muted">
            Preview rows only — no on-chain transaction has been submitted.
          </p>
        </div>
        <Link
          to="/transactions"
          className={buttonStyles({ variant: 'outline', size: 'sm' })}
        >
          View history
          <ArrowUpRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="hidden grid-cols-[1.6fr_0.8fr_0.7fr_auto] gap-4 border-b border-line bg-surface-raised px-6 py-2.5 text-[0.56rem] font-bold uppercase tracking-[0.14em] text-faint sm:grid">
        <span>Project</span>
        <span>Type</span>
        <span>Date</span>
        <span className="text-right">Amount / status</span>
      </div>

      <ul className="divide-y divide-line">
        {demoTransactions.map((transaction) => (
          <li
            key={transaction.id}
            className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-5 py-3.5 sm:grid-cols-[1.6fr_0.8fr_0.7fr_auto] sm:px-6"
          >
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-ink">
                {transaction.projectName}
              </p>
              <p className="mt-0.5 font-mono text-[0.6rem] text-faint">
                Ref {transaction.id}
              </p>
            </div>
            <div className="hidden items-center gap-1.5 text-[0.67rem] text-muted sm:flex">
              <ReceiptText className="size-3 text-faint" aria-hidden="true" />
              {transaction.type}
            </div>
            <p className="hidden text-[0.67rem] text-muted sm:block">
              {transaction.date}
            </p>
            <div className="flex items-center justify-end gap-3">
              <span className="text-right">
                <span className="block font-display text-xs font-bold text-ink">
                  {transaction.amount === null
                    ? '—'
                    : `${formatInteger(transaction.amount)} tUSD8`}
                </span>
                <span className="mt-0.5 block text-[0.58rem] text-faint sm:hidden">
                  {transaction.date}
                </span>
              </span>
              <span
                className={`inline-flex h-6 shrink-0 items-center rounded-full border px-2 text-[0.58rem] font-bold uppercase tracking-[0.1em] ${statusStyles[transaction.status] || statusStyles.Recorded}`}
              >
                {transaction.status}
              </span>
            </div>
          </li>
        ))}
      </ul>

      <div className="rounded-b-3xl border-t border-line bg-surface-raised px-5 py-3 text-[0.63rem] text-faint sm:px-6">
        Demo references are for layout preview and do not resolve on a block
        explorer.
      </div>
    </section>
  )
}

export default TransactionActivity
