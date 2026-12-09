import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  Check,
  CircleDot,
  HandCoins,
  Info,
  MapPin,
  ShieldCheck,
  Users,
  Wallet,
} from 'lucide-react'
import { Badge, StatusBadge } from '@/components/common/Badge'
import { Card } from '@/components/common/Card'
import { buttonStyles } from '@/components/common/Button'
import { EmptyState } from '@/components/common/EmptyState'
import { PageContainer } from '@/components/layout/PageContainer'
import { FundingProgress } from '@/components/projects/ProjectCard'
import { Reveal } from '@/components/motion/MotionPrimitives'
import { useNotifications } from '@/context/NotificationContext'
import { findDemoProject, DEMO_DATA_NOTICE } from '@/data/demoProjects'
import { formatInteger } from '@/utils/format'

const recordSections = [
  {
    title: 'Funding position',
    description:
      'Target, contributed amount and the remaining gap read from the escrow contract.',
    icon: HandCoins,
  },
  {
    title: 'Verification plan',
    description:
      'The conditions, reviewer group and evidence requirements agreed before funding.',
    icon: ShieldCheck,
  },
  {
    title: 'Contractor & payout',
    description:
      'The contractor wallet address and release schedule held by the contract.',
    icon: Wallet,
  },
  {
    title: 'On-chain activity',
    description:
      'Every contribution, verification decision and release linked to the explorer.',
    icon: CircleDot,
  },
]

function formatDate(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}

export function ProjectDetails() {
  const { projectId } = useParams()
  const { notify } = useNotifications()
  const project = findDemoProject(projectId)

  if (!project) {
    return (
      <PageContainer>
        <div className="mb-5">
          <Link
            to="/projects"
            className={buttonStyles({ variant: 'ghost', size: 'sm' })}
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            All projects
          </Link>
        </div>
        <Reveal className="grid gap-4 lg:grid-cols-[1.5fr_0.9fr]">
          <EmptyState
            icon={MapPin}
            eyebrow="No indexed record"
            title="This project is not in the preview registry"
            description={`No sample or on-chain project matches “${projectId || 'unknown'}”. The registry contract is not deployed in this build, and CivicProof does not substitute sample data for unknown IDs.`}
            action={
              <>
                <Link
                  to="/projects"
                  className={buttonStyles({ variant: 'primary', size: 'md' })}
                >
                  Discover projects
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
                <Link
                  to="/"
                  className={buttonStyles({ variant: 'outline', size: 'md' })}
                >
                  Back to dashboard
                </Link>
              </>
            }
          />

          <Card className="p-5 sm:p-6" interactive>
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="type-eyebrow text-faint">Project record</p>
                <h2 className="mt-1.5 font-display text-xl font-bold tracking-[-0.03em] text-ink">
                  What this page will resolve
                </h2>
              </div>
              <span className="grid size-9 place-items-center rounded-xl bg-mint text-brand-700">
                <BadgeCheck className="size-4" aria-hidden="true" />
              </span>
            </div>
            <ul className="mt-4 divide-y divide-line">
              {recordSections.map((section) => {
                const Icon = section.icon
                return (
                  <li
                    key={section.title}
                    className="flex gap-3 py-3 first:pt-1"
                  >
                    <Icon
                      className="mt-0.5 size-3.5 shrink-0 text-brand-600"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-xs font-semibold text-ink">
                        {section.title}
                      </p>
                      <p className="mt-0.5 text-[0.68rem] leading-relaxed text-muted">
                        {section.description}
                      </p>
                    </div>
                  </li>
                )
              })}
            </ul>
          </Card>
        </Reveal>
      </PageContainer>
    )
  }

  return (
    <PageContainer>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/projects"
          className={buttonStyles({ variant: 'ghost', size: 'sm' })}
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          All projects
        </Link>
        <Badge variant="lime" size="sm" dot>
          Demo project · not an on-chain record
        </Badge>
      </div>

      <Reveal className="overflow-hidden rounded-[2rem] border border-line bg-surface shadow-soft">
        <div className="grid lg:grid-cols-[1.1fr_1fr]">
          <div className="relative min-h-[260px] overflow-hidden bg-pine-900 lg:min-h-[420px]">
            <img
              src={project.image}
              alt={project.imageAlt}
              className="absolute inset-0 size-full object-cover"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-pine-950/65 via-transparent to-transparent"
              aria-hidden="true"
            />
            <div className="absolute inset-x-4 top-4 flex flex-wrap gap-1.5">
              <StatusBadge status={project.status} size="sm" />
              <Badge variant="dark" size="sm">
                {project.category}
              </Badge>
            </div>
            <p className="absolute bottom-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-pine-950/55 px-2.5 py-1 text-[0.65rem] font-medium text-white/85 backdrop-blur-md">
              <MapPin className="size-3 text-lime-300" aria-hidden="true" />
              {project.location}
            </p>
          </div>

          <div className="flex flex-col p-5 sm:p-7 lg:p-8">
            <p className="type-eyebrow text-brand-700">{project.community}</p>
            <h1 className="type-page-title mt-2 text-ink">{project.name}</h1>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              {project.summary}
            </p>

            <div className="mt-5">
              <FundingProgress project={project} />
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[0.67rem] text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Users className="size-3.5 text-faint" aria-hidden="true" />
                  {formatInteger(project.contributors)} contributors
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays
                    className="size-3.5 text-faint"
                    aria-hidden="true"
                  />
                  Closes {formatDate(project.deadline)}
                </span>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() =>
                  notify({
                    variant: 'info',
                    title: 'Demo project preview',
                    description:
                      'Sample projects are not connected to escrow. No transaction has been submitted.',
                  })
                }
                className={buttonStyles({ variant: 'primary', size: 'md' })}
              >
                <HandCoins className="size-4" aria-hidden="true" />
                Support this project
              </button>
              <a
                href="#verification-plan"
                className={buttonStyles({ variant: 'outline', size: 'md' })}
              >
                <ShieldCheck className="size-4" aria-hidden="true" />
                Verification plan
              </a>
            </div>

            <p className="mt-4 flex items-start gap-2 rounded-xl border border-lime-300/70 bg-lime-100/50 px-3 py-2.5 text-[0.66rem] leading-relaxed text-lime-600">
              <Info className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
              {DEMO_DATA_NOTICE} Contributions are disabled for preview
              projects.
            </p>
          </div>
        </div>
      </Reveal>

      <div className="mt-3.5 grid gap-3.5 lg:grid-cols-[1.4fr_0.9fr]">
        <Reveal className="space-y-3.5">
          <Card className="p-5 sm:p-7" interactive>
            <p className="type-eyebrow text-faint">Project brief</p>
            <h2 className="mt-1.5 font-display text-xl font-bold tracking-[-0.03em] text-ink">
              Why this project matters
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              {project.description}
            </p>
          </Card>

          <Card id="verification-plan" className="scroll-mt-24 p-5 sm:p-7" interactive>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="type-eyebrow text-faint">Release conditions</p>
                <h2 className="mt-1.5 font-display text-xl font-bold tracking-[-0.03em] text-ink">
                  Verification plan
                </h2>
              </div>
              <span className="grid size-9 place-items-center rounded-xl bg-mint text-brand-700">
                <ShieldCheck className="size-4" aria-hidden="true" />
              </span>
            </div>
            <ul className="mt-4 space-y-3">
              {project.verification.map((condition) => (
                <li key={condition} className="flex gap-2.5">
                  <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border border-brand-200 bg-mint">
                    <Check
                      className="size-2.5 text-brand-700"
                      aria-hidden="true"
                    />
                  </span>
                  <span className="text-xs leading-relaxed text-ink-soft">
                    {condition}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-4 rounded-xl border border-line bg-surface-raised p-3.5 text-[0.67rem] leading-relaxed text-muted">
              Evidence supports a community review. It does not independently
              prove physical work quality; funds follow the agreed conditions.
            </p>
          </Card>
        </Reveal>

        <Reveal className="space-y-3.5">
          <Card className="p-5 sm:p-6" interactive>
            <p className="type-eyebrow text-faint">Project facts</p>
            <dl className="mt-4 space-y-3.5">
              {[
                ['Community', project.community],
                ['Location', project.location],
                ['Category', project.category],
                ['Contractor', project.contractor],
                ['Published', formatDate(project.createdAt)],
                ['Deadline', formatDate(project.deadline)],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="flex items-start justify-between gap-4 border-b border-line pb-3 last:border-b-0 last:pb-0"
                >
                  <dt className="text-[0.67rem] text-faint">{label}</dt>
                  <dd className="max-w-[60%] text-right text-[0.72rem] font-medium text-ink-soft">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          </Card>

          <Card className="p-5 sm:p-6" interactive>
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="type-eyebrow text-faint">Funding position</p>
                <h2 className="mt-1.5 font-display text-lg font-bold tracking-[-0.03em] text-ink">
                  {formatInteger(project.raised)} /{' '}
                  {formatInteger(project.target)} tUSD8
                </h2>
              </div>
              <span className="grid size-9 place-items-center rounded-xl bg-mint text-brand-700">
                <HandCoins className="size-4" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-4">
              <FundingProgress project={project} showLabels={false} />
            </div>
            <p className="mt-3 text-[0.67rem] leading-relaxed text-muted">
              Remaining gap:{' '}
              <span className="font-semibold text-ink">
                {formatInteger(Math.max(project.target - project.raised, 0))}{' '}
                tUSD8
              </span>
            </p>
          </Card>
        </Reveal>
      </div>
    </PageContainer>
  )
}

export default ProjectDetails
