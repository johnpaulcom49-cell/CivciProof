import { Link } from 'react-router-dom'
import {
  ArrowUpRight,
  CalendarDays,
  ImageOff,
  MapPin,
  Users,
} from 'lucide-react'
import { StatusBadge } from '@/components/common/Badge'
import { getProjectDataLabel } from '@/services/projects'
import { formatInteger } from '@/utils/format'
import { cn } from '@/utils/cn'

function formatDeadline(value) {
  if (!value) return 'No deadline'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'No deadline'
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}

export function FundingProgress({ project, className, showLabels = true }) {
  const target = Number(project.target) || 0
  const raised = Number(project.raised) || 0
  const percent =
    target > 0 ? Math.min(100, Math.round((raised / target) * 100)) : 0

  return (
    <div className={cn('min-w-0', className)}>
      {showLabels ? (
        <div className="mb-2 flex items-end justify-between gap-3">
          <p className="text-[0.7rem] font-medium text-muted">
            <span className="font-display text-base font-bold tracking-[-0.02em] text-ink">
              {formatInteger(project.raised)}
            </span>{' '}
            <span className="text-faint">
              of {formatInteger(project.target)} tUSD8
            </span>
          </p>
          <p className="shrink-0 font-display text-sm font-bold text-brand-700">
            {percent}%
          </p>
        </div>
      ) : null}
      <div
        className="h-2 overflow-hidden rounded-full bg-surface-muted"
        role="progressbar"
        aria-label={`${project.name} funding progress`}
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={cn(
            'h-full rounded-full transition-[width] duration-700 ease-out',
            project.status === 'completed'
              ? 'bg-success-500'
              : project.status === 'verification'
                ? 'bg-info-500'
                : 'bg-gradient-to-r from-brand-700 via-brand-500 to-lime-400',
          )}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  )
}

export function ProjectCard({ project, className, compact = false }) {
  const target = Number(project.target) || 0
  const raised = Number(project.raised) || 0
  const percent =
    target > 0 ? Math.min(100, Math.round((raised / target) * 100)) : 0
  const dataLabel = getProjectDataLabel(project)

  return (
    <Link
      to={`/projects/${project.id}`}
      aria-label={`View ${project.name}`}
      className={cn(
        'group flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-surface shadow-soft transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-lift',
        className,
      )}
    >
      <div
        className={cn(
          'relative overflow-hidden bg-pine-900',
          compact ? 'aspect-[16/9]' : 'aspect-[16/10]',
        )}
      >
        {project.image ? (
          <img
            src={project.image}
            alt={project.imageAlt}
            loading="lazy"
            decoding="async"
            className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <span className="absolute inset-0 grid place-items-center bg-gradient-to-br from-pine-800 to-pine-950 text-white/35">
            <ImageOff className="size-8" aria-hidden="true" />
          </span>
        )}
        <div
          className="absolute inset-0 bg-gradient-to-t from-pine-950/70 via-pine-950/5 to-transparent"
          aria-hidden="true"
        />
        <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          <StatusBadge status={project.status} size="sm" />
          <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-pine-950/55 px-2 py-1 text-[0.55rem] font-bold uppercase tracking-[0.13em] text-white/80 backdrop-blur-md">
            {dataLabel}
          </span>
        </div>
        <p className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-pine-950/50 px-2.5 py-1 text-[0.63rem] font-medium text-white/85 backdrop-blur-md">
          <MapPin className="size-3 text-lime-300" aria-hidden="true" />
          {project.location}
        </p>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <p className="type-eyebrow text-brand-700">{project.community}</p>
        <h3
          className={cn(
            'mt-1.5 font-display font-bold tracking-[-0.03em] text-ink transition-colors group-hover:text-brand-800',
            compact ? 'text-lg leading-snug' : 'text-xl leading-tight',
          )}
        >
          {project.name}
        </h3>
        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted">
          {project.summary}
        </p>

        <div className="mt-auto pt-5">
          <FundingProgress project={project} />
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[0.65rem] text-muted">
            <span className="inline-flex items-center gap-1.5">
              <Users className="size-3 text-faint" aria-hidden="true" />
              {formatInteger(project.contributors)} contributors
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="size-3 text-faint" aria-hidden="true" />
              {formatDeadline(project.deadline)}
            </span>
          </div>

          <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3.5">
            <span className="text-[0.67rem] font-medium text-faint">
              {percent}% funded
            </span>
            <span className="inline-flex items-center gap-1 text-[0.72rem] font-semibold text-brand-700 transition group-hover:gap-1.5">
              View Project
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </span>
          </div>
        </div>
      </div>
    </Link>
  )
}

export default ProjectCard
