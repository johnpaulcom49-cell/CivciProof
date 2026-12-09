import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { Badge, StatusBadge } from '@/components/common/Badge'
import { FundingProgress } from '@/components/projects/ProjectCard'
import { demoProjects, demoStats } from '@/data/demoProjects'
import { formatInteger } from '@/utils/format'

const overallPercent = Math.round(
  (demoStats.totalContributed / demoStats.totalTarget) * 100,
)

const statusTone = {
  funding: 'bg-brand-500',
  verification: 'bg-info-500',
  completed: 'bg-success-500',
}

export function FundingOverview({ className }) {
  return (
    <section
      className={`flex flex-col rounded-3xl border border-line bg-surface p-5 shadow-soft sm:p-6 ${className || ''}`}
      aria-labelledby="funding-overview-heading"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <p className="type-eyebrow text-faint">Sample portfolio</p>
            <Badge variant="lime" size="xs">
              Demo
            </Badge>
          </div>
          <h2
            id="funding-overview-heading"
            className="mt-1.5 font-display text-xl font-bold tracking-[-0.03em] text-ink"
          >
            Funding progress overview
          </h2>
        </div>
        <Link
          to="/projects"
          className="inline-flex shrink-0 items-center gap-1 text-[0.7rem] font-semibold text-brand-700 transition hover:text-brand-800"
        >
          View all
          <ArrowUpRight className="size-3" aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-4 rounded-2xl bg-pine-950 p-4 text-white">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="type-eyebrow text-white/40">Total raised</p>
            <p className="mt-1 font-display text-[1.7rem] font-bold leading-none tracking-[-0.035em]">
              {formatInteger(demoStats.totalContributed)}
              <span className="ml-1.5 text-xs font-semibold text-white/45">
                tUSD8
              </span>
            </p>
          </div>
          <p className="font-display text-2xl font-bold text-lime-300">
            {overallPercent}%
          </p>
        </div>
        <div
          className="mt-3 h-2 overflow-hidden rounded-full bg-white/10"
          role="progressbar"
          aria-label="Demo portfolio funding progress"
          aria-valuenow={overallPercent}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-brand-400 via-lime-400 to-lime-300"
            style={{ width: `${overallPercent}%` }}
          />
        </div>
        <div className="mt-2 flex items-center justify-between text-[0.62rem] text-white/40">
          <span>Across {demoStats.totalProjects} sample projects</span>
          <span>Goal {formatInteger(demoStats.totalTarget)} tUSD8</span>
        </div>
      </div>

      <ul className="mt-4 flex-1 space-y-3.5">
        {demoProjects.map((project) => (
          <li key={project.id}>
            <div className="flex items-center justify-between gap-3">
              <span className="flex min-w-0 items-center gap-2">
                <span
                  className={`size-1.5 shrink-0 rounded-full ${statusTone[project.status] || 'bg-brand-500'}`}
                  aria-hidden="true"
                />
                <span className="truncate text-xs font-medium text-ink-soft">
                  {project.name}
                </span>
              </span>
              <span className="shrink-0 text-[0.65rem] font-semibold text-muted">
                {formatInteger(project.raised)} / {formatInteger(project.target)}
              </span>
            </div>
            <FundingProgress
              project={project}
              className="mt-1.5"
              showLabels={false}
            />
          </li>
        ))}
      </ul>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3.5">
        <span className="inline-flex items-center gap-1.5 text-[0.63rem] text-muted">
          <StatusBadge status="funding" size="xs" />
          {demoStats.activeFunding} active
        </span>
        <span className="inline-flex items-center gap-1.5 text-[0.63rem] text-muted">
          <StatusBadge status="completed" size="xs" />
          {demoStats.completed} completed
        </span>
      </div>
    </section>
  )
}

export default FundingOverview
