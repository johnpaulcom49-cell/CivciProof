import { Link } from 'react-router-dom'
import { ArrowUpRight, HandCoins } from 'lucide-react'
import { Badge } from '@/components/common/Badge'
import { buttonStyles } from '@/components/common/Button'
import { demoContributions } from '@/data/demoProjects'
import { formatInteger } from '@/utils/format'

export function ContributionsList({ className }) {
  const total = demoContributions.reduce(
    (sum, contribution) => sum + contribution.amount,
    0,
  )

  return (
    <section
      className={`flex flex-col rounded-3xl border border-line bg-surface p-5 shadow-soft sm:p-6 ${className || ''}`}
      aria-labelledby="recent-contributions-heading"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <p className="type-eyebrow text-faint">Your activity</p>
            <Badge variant="lime" size="xs">
              Demo
            </Badge>
          </div>
          <h2
            id="recent-contributions-heading"
            className="mt-1.5 font-display text-xl font-bold tracking-[-0.03em] text-ink"
          >
            My recent contributions
          </h2>
        </div>
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-mint text-brand-700">
          <HandCoins className="size-4" aria-hidden="true" />
        </span>
      </div>

      <div className="mt-4 rounded-2xl border border-brand-100 bg-mint/60 px-4 py-3">
        <p className="type-eyebrow text-brand-700">Sample contributed</p>
        <p className="mt-1 font-display text-2xl font-bold tracking-[-0.03em] text-pine-900">
          {formatInteger(total)}{' '}
          <span className="text-sm font-semibold text-brand-700">tUSD8</span>
        </p>
      </div>

      <ul className="mt-4 flex-1 divide-y divide-line">
        {demoContributions.map((contribution) => (
          <li key={contribution.id}>
            <Link
              to={`/projects/${contribution.projectId}`}
              className="group flex items-center gap-3 py-3"
            >
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-surface-muted text-brand-700 transition group-hover:bg-mint">
                <HandCoins className="size-3.5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-semibold text-ink transition group-hover:text-brand-800">
                  {contribution.projectName}
                </span>
                <span className="mt-0.5 block text-[0.63rem] text-muted">
                  {contribution.status} · {contribution.date}
                </span>
              </span>
              <span className="shrink-0 text-right">
                <span className="block font-display text-sm font-bold text-ink">
                  {formatInteger(contribution.amount)}
                </span>
                <span className="block text-[0.58rem] text-faint">tUSD8</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <Link
        to="/contributions"
        className={buttonStyles({
          variant: 'outline',
          size: 'sm',
          fullWidth: true,
          className: 'mt-3',
        })}
      >
        View all contributions
        <ArrowUpRight className="size-3.5" aria-hidden="true" />
      </Link>
    </section>
  )
}

export default ContributionsList
