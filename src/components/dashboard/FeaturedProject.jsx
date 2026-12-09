import { Link } from 'react-router-dom'
import { ArrowUpRight, CalendarDays, MapPin, Users } from 'lucide-react'
import { Badge, StatusBadge } from '@/components/common/Badge'
import { FundingProgress } from '@/components/projects/ProjectCard'
import { formatInteger } from '@/utils/format'

function formatDeadline(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'No deadline'
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}

export function FeaturedProject({ project }) {
  return (
    <article className="group relative overflow-hidden rounded-3xl border border-line bg-surface shadow-soft transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-lift">
      <div className="grid lg:grid-cols-[1.08fr_1fr]">
        <div className="relative min-h-[240px] overflow-hidden bg-pine-900 lg:min-h-full">
          <img
            src={project.image}
            alt={project.imageAlt}
            className="absolute inset-0 size-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-pine-950/75 via-pine-950/10 to-transparent lg:bg-gradient-to-r lg:from-transparent lg:via-pine-950/5 lg:to-surface/10"
            aria-hidden="true"
          />
          <div className="absolute inset-x-4 top-4 flex items-start justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              <Badge variant="lime" size="sm" dot>
                Featured
              </Badge>
              <StatusBadge status={project.status} size="sm" />
            </div>
            <span className="rounded-full border border-white/20 bg-pine-950/55 px-2 py-1 text-[0.55rem] font-bold uppercase tracking-[0.13em] text-white/80 backdrop-blur-md">
              Demo
            </span>
          </div>
          <p className="absolute bottom-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-pine-950/50 px-2.5 py-1 text-[0.63rem] font-medium text-white/85 backdrop-blur-md">
            <MapPin className="size-3 text-lime-300" aria-hidden="true" />
            {project.location}
          </p>
        </div>

        <div className="flex flex-col p-5 sm:p-6 lg:p-7">
          <p className="type-eyebrow text-brand-700">{project.community}</p>
          <h2 className="mt-2 font-display text-2xl font-bold leading-tight tracking-[-0.035em] text-ink sm:text-[1.7rem]">
            {project.name}
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-muted">
            {project.summary}
          </p>

          <div className="mt-5">
            <FundingProgress project={project} />
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[0.65rem] text-muted">
              <span className="inline-flex items-center gap-1.5">
                <Users className="size-3 text-faint" aria-hidden="true" />
                {formatInteger(project.contributors)} contributors
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="size-3 text-faint" aria-hidden="true" />
                Closes {formatDeadline(project.deadline)}
              </span>
            </div>
          </div>

          <Link
            to={`/projects/${project.id}`}
            className="mt-auto inline-flex items-center gap-1.5 pt-6 text-sm font-semibold text-brand-800 transition hover:gap-2"
          >
            View Project
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  )
}

export default FeaturedProject
