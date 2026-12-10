import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  Check,
  CircleDot,
  Coins,
  ExternalLink,
  FileText,
  HandCoins,
  ImageOff,
  Info,
  MapPin,
  ShieldCheck,
  Users,
  Wallet,
} from 'lucide-react'
import { getFundingStatusMeta } from '@/config/projectOptions'
import { Badge, StatusBadge } from '@/components/common/Badge'
import { Card } from '@/components/common/Card'
import { buttonStyles } from '@/components/common/Button'
import { CopyButton } from '@/components/common/CopyButton'
import { EmptyState } from '@/components/common/EmptyState'
import { Modal } from '@/components/common/Modal'
import { PageContainer } from '@/components/layout/PageContainer'
import { FundingProgress } from '@/components/projects/ProjectCard'
import { Reveal } from '@/components/motion/MotionPrimitives'
import { useNotifications } from '@/context/NotificationContext'
import {
  DEMO_DATA_NOTICE,
  demoTransactions,
  findDemoProject,
} from '@/data/demoProjects'
import {
  getLocalProject,
  getProjectPublicationLabel,
  isValidEvmAddress,
} from '@/services/projects'
import {
  formatDateTime,
  formatInteger,
  shortenAddress,
} from '@/utils/format'
import { cn } from '@/utils/cn'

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

const lifecycleStates = [
  'Draft',
  'Funding',
  'Successfully Funded',
  'Funding Failed',
  'Awaiting Completion',
  'Under Verification',
  'Disputed',
  'Completed',
  'Refund Available',
]

function formatDate(value, { time = false } = {}) {
  if (!value) return 'Not set'
  const date = new Date(
    String(value).length === 10 ? `${value}T12:00:00` : value,
  )
  if (Number.isNaN(date.getTime())) return 'Not set'
  if (time) return formatDateTime(date)
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}

function buildDemoTimeline(project) {
  const fundingClosed =
    project.status !== 'funding' ? 'complete' : 'current'
  const reviewClosed = project.status === 'completed' ? 'complete' : 'upcoming'

  return [
    {
      date: project.createdAt,
      title: 'Sample project listed',
      description:
        'Entered the preview registry for interface development. No contract record exists.',
      state: 'complete',
    },
    {
      date: project.deadline,
      title: 'Funding window',
      description:
        project.status === 'funding'
          ? 'Sample contributions are still open in this preview.'
          : 'The sample funding window has closed.',
      state: fundingClosed,
    },
    {
      date: null,
      title: 'Evidence and verification',
      description:
        project.status === 'verification'
          ? 'Sample evidence is shown as under community review.'
          : 'Verification begins after the contractor reports completion.',
      state:
        project.status === 'verification'
          ? 'current'
          : project.status === 'completed'
            ? 'complete'
            : 'upcoming',
    },
    {
      date: null,
      title: 'Escrow release',
      description:
        project.status === 'completed'
          ? 'The sample record shows a completed release.'
          : 'Funds are released only after verification and any challenge period.',
      state: reviewClosed,
    },
  ]
}

function SectionCard({ children, className, ...props }) {
  return (
    <Card className={cn('p-5 sm:p-6', className)} interactive {...props}>
      {children}
    </Card>
  )
}

function SectionHeading({ eyebrow, title, icon: Icon, actions }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="type-eyebrow text-faint">{eyebrow}</p>
        <h2 className="mt-1.5 font-display text-xl font-bold tracking-[-0.03em] text-ink">
          {title}
        </h2>
      </div>
      {actions ||
        (Icon ? (
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-mint text-brand-700">
            <Icon className="size-4" aria-hidden="true" />
          </span>
        ) : null)}
    </div>
  )
}

function LifecycleList({ status }) {
  const meta = getFundingStatusMeta(status)
  const activeLabel = meta.label

  return (
    <div className="flex flex-wrap gap-1.5">
      {lifecycleStates.map((state) => (
        <span
          key={state}
          className={cn(
            'rounded-full border px-2 py-1 text-[0.56rem] font-semibold uppercase tracking-[0.08em]',
            state === activeLabel
              ? 'border-brand-300 bg-mint text-brand-800'
              : 'border-line bg-surface-raised text-faint',
          )}
        >
          {state}
        </span>
      ))}
    </div>
  )
}

function TimelineItem({ item, last }) {
  return (
    <li className="relative flex gap-3 pb-4 last:pb-0">
      {!last ? (
        <span
          className="absolute left-[0.43rem] top-4 h-full w-px bg-line"
          aria-hidden="true"
        />
      ) : null}
      <span
        className={cn(
          'relative mt-1 size-3.5 shrink-0 rounded-full border-2',
          item.state === 'complete'
            ? 'border-brand-600 bg-brand-600'
            : item.state === 'current'
              ? 'border-brand-500 bg-lime-300 ring-4 ring-brand-100'
              : 'border-line-strong bg-surface',
        )}
        aria-hidden="true"
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-xs font-semibold text-ink">{item.title}</p>
          <p className="text-[0.6rem] text-faint">{formatDate(item.date)}</p>
        </div>
        <p className="mt-1 text-[0.66rem] leading-relaxed text-muted">
          {item.description}
        </p>
      </div>
    </li>
  )
}

function VerificationFacts({ project, isLocal }) {
  if (!isLocal) {
    return (
      <p className="rounded-xl border border-lime-300/70 bg-lime-100/45 p-3 text-[0.65rem] leading-relaxed text-lime-600">
        This sample brief lists conditions for preview only. No verifier
        eligibility has been established and no contract vote can occur.
      </p>
    )
  }

  return (
    <dl className="mt-4 grid gap-2.5 rounded-xl border border-line bg-surface-raised p-3.5 sm:grid-cols-2">
      {[
        [
          'Verifier wallets',
          `${(project.verifierAddresses || []).length} proposed`,
        ],
        [
          'Approval threshold',
          `${project.minimumApprovalPercentage || 0}%`,
        ],
        ['Evidence deadline', formatDate(project.verificationDeadline)],
        ['Challenge period', `${project.challengePeriodDays || 0} days`],
        ['Dispute resolver', shortenAddress(project.disputeResolver, 6, 4)],
        ['Eligibility', 'Required before voting'],
      ].map(([label, value]) => (
        <div key={label}>
          <dt className="text-[0.58rem] text-faint">{label}</dt>
          <dd className="mt-0.5 text-[0.68rem] font-semibold text-ink-soft">
            {value || 'Not set'}
          </dd>
        </div>
      ))}
    </dl>
  )
}

export function ProjectDetails() {
  const { projectId } = useParams()
  const { notify } = useNotifications()
  const [lightbox, setLightbox] = useState(null)

  const localProject = getLocalProject(projectId)
  const project = localProject || findDemoProject(projectId)
  const isLocal = Boolean(project?.isLocalDraft)
  const isOnChain = Boolean(project?.publication?.onChain)
  const isDemo = Boolean(project && !isLocal && !isOnChain)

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
            description={`No sample, local draft or on-chain project matches “${projectId || 'unknown'}”. The registry contract is not deployed in this build, and CivicProof does not substitute sample data for unknown IDs.`}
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
                  to="/create-project"
                  className={buttonStyles({ variant: 'outline', size: 'md' })}
                >
                  Create a project
                </Link>
              </>
            }
          />

          <Card className="p-5 sm:p-6" interactive>
            <SectionHeading
              eyebrow="Project record"
              title="What this page will resolve"
              icon={BadgeCheck}
            />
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

  const target = Number(project.target) || 0
  const raised = Number(project.raised) || 0
  const remaining = Math.max(target - raised, 0)
  const meta = getFundingStatusMeta(project.status)
  const evidence = project.evidence || {}
  const cover = isLocal
    ? evidence.cover || null
    : project.image
      ? {
          id: 'demo-cover',
          name: 'Sample project cover',
          preview: project.image,
          size: null,
          hash: null,
        }
      : null
  const photos = isLocal && Array.isArray(evidence.photos) ? evidence.photos : []
  const documents =
    isLocal && Array.isArray(evidence.documents) ? evidence.documents : []
  const gallery = [cover, ...photos].filter(Boolean)
  const transactions = isLocal
    ? Array.isArray(project.transactions)
      ? project.transactions
      : []
    : demoTransactions.filter(
        (transaction) => transaction.projectName === project.name,
      )
  const timeline = isLocal
    ? Array.isArray(project.timeline)
      ? project.timeline
      : []
    : buildDemoTimeline(project)
  const contractorAddress =
    project.contractorAddress ||
    (isValidEvmAddress(project.contractor) ? project.contractor : null)
  const contractorName =
    project.contractor && !isValidEvmAddress(project.contractor)
      ? project.contractor
      : null
  const publicationLabel = getProjectPublicationLabel(project)

  const handleSupport = () => {
    notify({
      variant: 'info',
      title: isLocal ? 'Draft not published' : 'Demo project preview',
      description: isLocal
        ? 'This project is a browser-local draft. It has no escrow contract, so contributions cannot be accepted.'
        : 'Sample projects are not connected to escrow. No transaction has been submitted.',
    })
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
        {isLocal ? (
          <Badge variant="warning" size="sm" dot>
            Local draft · not an on-chain record
          </Badge>
        ) : isOnChain ? (
          <Badge variant="success" size="sm" dot>
            Published on-chain
          </Badge>
        ) : (
          <Badge variant="lime" size="sm" dot>
            Demo project · not an on-chain record
          </Badge>
        )}
      </div>

      {isLocal ? (
        <Reveal className="mb-4 flex flex-col gap-3 rounded-2xl border border-warning-100 bg-warning-50 px-4 py-3.5 sm:flex-row sm:items-start">
          <Info
            className="mt-0.5 size-4 shrink-0 text-warning-500"
            aria-hidden="true"
          />
          <div className="text-[0.72rem] leading-relaxed text-warning-600">
            <p>
              <span className="font-semibold">{publicationLabel}.</span> This
              record is saved in this browser only. Its evidence files are local
              references, no wallet transaction has been sent and no funds are
              held in escrow.
            </p>
          </div>
        </Reveal>
      ) : null}

      <Reveal className="overflow-hidden rounded-[2rem] border border-line bg-surface shadow-soft">
        <div className="grid lg:grid-cols-[1.1fr_1fr]">
          <div className="relative min-h-[260px] overflow-hidden bg-pine-900 lg:min-h-[440px]">
            {project.image ? (
              <img
                src={project.image}
                alt={project.imageAlt}
                className="absolute inset-0 size-full object-cover"
              />
            ) : (
              <div className="absolute inset-0 grid place-items-center bg-gradient-to-br from-pine-800 to-pine-950 text-white/35">
                <div className="text-center">
                  <ImageOff className="mx-auto size-9" aria-hidden="true" />
                  <p className="mt-2 text-[0.65rem] font-semibold uppercase tracking-[0.14em]">
                    No cover uploaded
                  </p>
                </div>
              </div>
            )}
            <div
              className="absolute inset-0 bg-gradient-to-t from-pine-950/70 via-transparent to-transparent"
              aria-hidden="true"
            />
            <div className="absolute inset-x-4 top-4 flex flex-wrap gap-1.5">
              <StatusBadge status={project.status} size="sm" />
              <Badge variant="dark" size="sm">
                {project.category || 'Uncategorised'}
              </Badge>
              {isDemo ? (
                <Badge variant="dark" size="sm">
                  Demo
                </Badge>
              ) : null}
            </div>
            <p className="absolute bottom-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-pine-950/55 px-2.5 py-1 text-[0.65rem] font-medium text-white/85 backdrop-blur-md">
              <MapPin className="size-3 text-lime-300" aria-hidden="true" />
              {project.location || 'Location not set'}
            </p>
          </div>

          <div className="flex flex-col p-5 sm:p-7 lg:p-8">
            <p className="type-eyebrow text-brand-700">
              {project.community || 'Community project'}
            </p>
            <h1 className="type-page-title mt-2 text-ink">{project.name}</h1>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              {project.summary ||
                project.description ||
                'No summary has been added to this record yet.'}
            </p>

            <div className="mt-5">
              <FundingProgress project={{ ...project, target, raised }} />
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[0.67rem] text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Users className="size-3.5 text-faint" aria-hidden="true" />
                  {formatInteger(project.contributors || 0)} contributors
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays
                    className="size-3.5 text-faint"
                    aria-hidden="true"
                  />
                  {isLocal ? 'Funding deadline' : 'Closes'}{' '}
                  {formatDate(project.deadline)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck
                    className="size-3.5 text-faint"
                    aria-hidden="true"
                  />
                  {meta.label}
                </span>
              </div>
            </div>

            <p className="mt-4 rounded-xl border border-line bg-surface-raised px-3 py-2.5 text-[0.66rem] leading-relaxed text-muted">
              {meta.description}
            </p>

            <div className="mt-5 flex flex-wrap gap-2.5">
              {isLocal ? (
                <>
                  <Link
                    to={`/create-project?draft=${project.id}`}
                    className={buttonStyles({ variant: 'primary', size: 'md' })}
                  >
                    <FileText className="size-4" aria-hidden="true" />
                    Continue editing
                  </Link>
                  <button
                    type="button"
                    onClick={handleSupport}
                    className={buttonStyles({ variant: 'outline', size: 'md' })}
                  >
                    <Wallet className="size-4" aria-hidden="true" />
                    Why can’t I fund this?
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleSupport}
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
                </>
              )}
            </div>

            <p className="mt-4 flex items-start gap-2 rounded-xl border border-lime-300/70 bg-lime-100/50 px-3 py-2.5 text-[0.66rem] leading-relaxed text-lime-600">
              <Info className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
              {isLocal
                ? 'Local drafts cannot accept contributions. No transaction will be submitted until the registry and escrow contracts are deployed and a real receipt confirms publication.'
                : `${DEMO_DATA_NOTICE} Contributions are disabled for preview projects.`}
            </p>
          </div>
        </div>
      </Reveal>

      <div className="mt-3.5 grid gap-3.5 lg:grid-cols-[1.4fr_0.9fr]">
        <div className="min-w-0 space-y-3.5">
          <Reveal>
            <SectionCard>
              <SectionHeading
                eyebrow="Project brief"
                title="Why this project matters"
                icon={FileText}
              />
              <p className="mt-3 text-sm leading-relaxed text-muted">
                {project.description || 'No detailed description has been added yet.'}
              </p>
              {project.problem ? (
                <div className="mt-4 rounded-2xl border border-line bg-surface-raised p-4">
                  <p className="type-eyebrow text-faint">Problem being solved</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-soft">
                    {project.problem}
                  </p>
                </div>
              ) : null}
            </SectionCard>
          </Reveal>

          <Reveal>
            <SectionCard>
              <SectionHeading
                eyebrow="Community information"
                title="Who is behind the work"
                icon={Users}
              />
              <dl className="mt-4 grid gap-3 sm:grid-cols-2">
                {[
                  ['Community', project.community || 'Not set'],
                  ['Location', project.location || 'Not set'],
                  ['Category', project.category || 'Not set'],
                  [
                    'Location notes',
                    project.locationDescription ||
                      'No additional location description has been added.',
                  ],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="rounded-xl border border-line bg-surface-raised p-3.5"
                  >
                    <dt className="text-[0.58rem] uppercase tracking-[0.12em] text-faint">
                      {label}
                    </dt>
                    <dd className="mt-1 text-[0.7rem] leading-relaxed text-ink-soft">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
            </SectionCard>
          </Reveal>

          <Reveal>
            <SectionCard>
              <SectionHeading
                eyebrow="Contractor information"
                title="Who receives the escrow release"
                icon={Wallet}
              />
              <div className="mt-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface-raised p-3.5">
                  <div className="min-w-0">
                    <p className="text-[0.58rem] uppercase tracking-[0.12em] text-faint">
                      Contractor
                    </p>
                    <p className="mt-1 truncate text-xs font-semibold text-ink">
                      {contractorName || 'Wallet address only'}
                    </p>
                  </div>
                  {contractorAddress ? (
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[0.65rem] text-ink-soft">
                        {shortenAddress(contractorAddress, 8, 6)}
                      </span>
                      <CopyButton value={contractorAddress} iconOnly size="xs" />
                    </div>
                  ) : (
                    <Badge variant="neutral" size="xs">
                      {isLocal ? 'Not set' : 'Not published in preview'}
                    </Badge>
                  )}
                </div>
                <p className="text-xs leading-relaxed text-muted">
                  {project.contractorDescription ||
                    (isLocal
                      ? 'No contractor scope has been described yet.'
                      : 'The contractor is responsible for the works described in the project brief. Release follows the verification plan below, not the funding target alone.')}
                </p>
              </div>
            </SectionCard>
          </Reveal>

          <Reveal>
            <SectionCard>
              <SectionHeading
                eyebrow="Evidence gallery"
                title="What supports the project"
                icon={BadgeCheck}
                actions={
                  <Badge variant={isLocal ? 'warning' : 'lime'} size="xs">
                    {isLocal ? 'Local references' : 'Sample'}
                  </Badge>
                }
              />

              {gallery.length ? (
                <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                  {gallery.map((item, index) => (
                    <button
                      key={item.id || item.name}
                      type="button"
                      onClick={() => setLightbox(item)}
                      className={cn(
                        'group relative overflow-hidden rounded-2xl border border-line bg-surface-raised text-left',
                        index === 0 && gallery.length > 1
                          ? 'sm:col-span-2'
                          : '',
                      )}
                    >
                      <img
                        src={item.preview || project.image}
                        alt={item.name || `Project evidence ${index + 1}`}
                        loading="lazy"
                        className={cn(
                          'w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]',
                          index === 0 && gallery.length > 1
                            ? 'aspect-[16/7]'
                            : 'aspect-[16/9]',
                        )}
                      />
                      <span className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-pine-950/80 to-transparent px-3 pb-2 pt-6 text-[0.6rem] font-medium text-white/85">
                        <span className="truncate">{item.name}</span>
                        {item.size ? (
                          <span className="shrink-0 text-white/55">
                            {formatInteger(Math.round(item.size / 1024))} KB
                          </span>
                        ) : null}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="mt-4 grid place-items-center rounded-2xl border border-dashed border-line-strong bg-surface-raised px-4 py-8 text-center">
                  <ImageOff className="size-6 text-faint" aria-hidden="true" />
                  <p className="mt-2 text-xs font-semibold text-ink">
                    No evidence images attached
                  </p>
                  <p className="mt-1 max-w-sm text-[0.65rem] leading-relaxed text-muted">
                    {isLocal
                      ? 'Continue editing the draft to add a cover image or supporting photographs.'
                      : 'This sample record has no additional evidence gallery.'}
                  </p>
                </div>
              )}

              {documents.length ? (
                <div className="mt-4">
                  <p className="type-eyebrow text-faint">Documents</p>
                  <ul className="mt-2 space-y-2">
                    {documents.map((document) => (
                      <li
                        key={document.id || document.name}
                        className="flex items-center gap-3 rounded-xl border border-line bg-surface-raised p-3"
                      >
                        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-mint text-brand-700">
                          <FileText className="size-3.5" aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[0.68rem] font-semibold text-ink">
                            {document.name}
                          </span>
                          <span className="mt-0.5 block truncate font-mono text-[0.56rem] text-faint">
                            {document.hash
                              ? `SHA-256 ${document.hash}`
                              : 'Hash unavailable'}
                          </span>
                        </span>
                        {document.size ? (
                          <span className="shrink-0 text-[0.58rem] text-faint">
                            {formatInteger(Math.round(document.size / 1024))} KB
                          </span>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <p className="mt-4 flex items-start gap-2 rounded-xl border border-line bg-surface-raised px-3 py-2.5 text-[0.64rem] leading-relaxed text-muted">
                <Info className="mt-0.5 size-3 shrink-0 text-faint" aria-hidden="true" />
                {isLocal
                  ? 'Evidence files are compressed local references stored in this browser. They are not uploaded, pinned or permanently available on-chain.'
                  : 'Evidence shown here is sample imagery used to demonstrate the interface. It is not proof of completed work.'}
              </p>
            </SectionCard>
          </Reveal>

          <Reveal>
            <SectionCard id="verification-plan" className="scroll-mt-24">
              <SectionHeading
                eyebrow="Release conditions"
                title="Verification plan"
                icon={ShieldCheck}
                actions={
                  <Badge variant={isLocal ? 'warning' : 'lime'} size="xs">
                    {isLocal ? 'Draft terms' : 'Sample terms'}
                  </Badge>
                }
              />
              <ul className="mt-4 space-y-3">
                {(project.verification || []).map((condition) => (
                  <li key={condition} className="flex gap-2.5">
                    <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border border-brand-200 bg-mint">
                      <Check className="size-2.5 text-brand-700" aria-hidden="true" />
                    </span>
                    <span className="text-xs leading-relaxed text-ink-soft">
                      {condition}
                    </span>
                  </li>
                ))}
              </ul>
              <VerificationFacts project={project} isLocal={isLocal} />
              <p className="mt-4 rounded-xl border border-line bg-surface-raised p-3.5 text-[0.67rem] leading-relaxed text-muted">
                Evidence supports a community review. It does not independently
                prove physical work quality; funds follow the agreed conditions.
                Verifier eligibility must be established before voting begins.
              </p>
            </SectionCard>
          </Reveal>

          <Reveal>
            <SectionCard>
              <SectionHeading
                eyebrow="Transaction activity"
                title="Contributions and releases"
                icon={Coins}
                actions={
                  <Badge variant={isLocal ? 'warning' : 'lime'} size="xs">
                    {isLocal ? 'No transactions' : 'Sample rows'}
                  </Badge>
                }
              />

              {transactions.length ? (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[34rem] text-left">
                    <thead>
                      <tr className="border-b border-line text-[0.56rem] uppercase tracking-[0.12em] text-faint">
                        <th className="pb-2 font-semibold">Record</th>
                        <th className="pb-2 font-semibold">Type</th>
                        <th className="pb-2 text-right font-semibold">Amount</th>
                        <th className="pb-2 text-right font-semibold">Status</th>
                        <th className="pb-2 text-right font-semibold">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {transactions.map((transaction) => (
                        <tr key={transaction.id}>
                          <td className="py-2.5 font-mono text-[0.62rem] text-ink-soft">
                            {transaction.id}
                          </td>
                          <td className="py-2.5 text-[0.65rem] text-muted">
                            {transaction.type}
                          </td>
                          <td className="py-2.5 text-right text-[0.65rem] font-semibold text-ink">
                            {transaction.amount
                              ? `${formatInteger(transaction.amount)} tUSD8`
                              : '—'}
                          </td>
                          <td className="py-2.5 text-right">
                            <span className="text-[0.6rem] font-medium text-muted">
                              {transaction.status}
                            </span>
                          </td>
                          <td className="py-2.5 text-right text-[0.6rem] text-faint">
                            {transaction.date}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="mt-4 rounded-2xl border border-dashed border-line-strong bg-surface-raised px-4 py-7 text-center">
                  <CircleDot className="mx-auto size-5 text-faint" aria-hidden="true" />
                  <p className="mt-2 text-xs font-semibold text-ink">
                    No transaction activity
                  </p>
                  <p className="mx-auto mt-1 max-w-sm text-[0.65rem] leading-relaxed text-muted">
                    {isLocal
                      ? 'This draft has not been published and no funds have moved. A publication transaction will appear here only after a successful on-chain receipt.'
                      : 'No sample transactions are attached to this project.'}
                  </p>
                </div>
              )}

              <p className="mt-4 text-[0.62rem] leading-relaxed text-faint">
                {isLocal
                  ? 'No transaction hash exists for a local draft. CivicProof will not display a fabricated hash.'
                  : 'Sample transaction rows demonstrate layout only. They are not explorer-verifiable QDay Aevum records.'}
              </p>
            </SectionCard>
          </Reveal>
        </div>

        <div className="min-w-0 space-y-3.5">
          <Reveal>
            <SectionCard>
              <SectionHeading
                eyebrow="Project facts"
                title="At a glance"
                icon={CalendarDays}
              />
              <dl className="mt-4 space-y-3.5">
                {[
                  ['Community', project.community || 'Not set'],
                  ['Location', project.location || 'Not set'],
                  ['Category', project.category || 'Not set'],
                  ['Created', formatDate(project.createdAt)],
                  ['Funding deadline', formatDate(project.deadline)],
                  [
                    'Data source',
                    isLocal
                      ? 'Local browser draft'
                      : isOnChain
                        ? 'Registry contract'
                        : 'Sample preview data',
                  ],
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
            </SectionCard>
          </Reveal>

          <Reveal>
            <SectionCard>
              <SectionHeading
                eyebrow="Funding position"
                title={`${formatInteger(raised)} / ${formatInteger(target)} tUSD8`}
                icon={HandCoins}
              />
              <div className="mt-4">
                <FundingProgress
                  project={{ ...project, target, raised }}
                  showLabels={false}
                />
              </div>
              <dl className="mt-4 space-y-2.5">
                {[
                  ['Target', `${formatInteger(target)} tUSD8`],
                  ['Raised', `${formatInteger(raised)} tUSD8`],
                  ['Remaining', `${formatInteger(remaining)} tUSD8`],
                  ['Contributors', formatInteger(project.contributors || 0)],
                ].map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between gap-3">
                    <dt className="text-[0.65rem] text-faint">{label}</dt>
                    <dd className="text-[0.7rem] font-semibold text-ink-soft">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="mt-3 text-[0.64rem] leading-relaxed text-muted">
                {isLocal
                  ? 'A draft has no escrow balance. These figures come from the wizard, not from a contract read.'
                  : 'Sample funding figures for interface preview. No escrow contract holds these amounts.'}
              </p>
            </SectionCard>
          </Reveal>

          <Reveal>
            <SectionCard>
              <SectionHeading
                eyebrow="Project status"
                title="Funding state"
                icon={ShieldCheck}
                actions={<StatusBadge status={project.status} size="sm" />}
              />
              <p className="mt-3 text-xs leading-relaxed text-muted">
                {meta.description}
              </p>
              <div className="mt-4">
                <p className="type-eyebrow text-faint">Supported lifecycle</p>
                <div className="mt-2">
                  <LifecycleList status={project.status} />
                </div>
              </div>
              <p className="mt-3 text-[0.62rem] leading-relaxed text-faint">
                {isLocal
                  ? 'This draft cannot move to a funding state until a real publication transaction succeeds.'
                  : 'Sample state shown for layout. Demo projects are never presented as deployed contracts.'}
              </p>
            </SectionCard>
          </Reveal>

          <Reveal>
            <SectionCard>
              <SectionHeading
                eyebrow="Project timeline"
                title="Milestones"
                icon={CalendarDays}
                actions={
                  <Badge variant={isLocal ? 'warning' : 'lime'} size="xs">
                    {isLocal ? 'Draft plan' : 'Sample'}
                  </Badge>
                }
              />
              <ol className="mt-4">
                {timeline.map((item, index) => (
                  <TimelineItem
                    key={`${item.title}-${index}`}
                    item={item}
                    last={index === timeline.length - 1}
                  />
                ))}
              </ol>
            </SectionCard>
          </Reveal>

          {(project.verifierAddresses || []).length ? (
            <Reveal>
              <SectionCard>
                <SectionHeading
                  eyebrow="Reviewer group"
                  title="Proposed verifiers"
                  icon={Users}
                />
                <ul className="mt-3 space-y-2">
                  {project.verifierAddresses.map((address) => (
                    <li
                      key={address}
                      className="flex items-center justify-between gap-2 rounded-lg border border-line bg-surface-raised px-2.5 py-2"
                    >
                      <span className="truncate font-mono text-[0.62rem] text-ink-soft">
                        {shortenAddress(address, 8, 6)}
                      </span>
                      <CopyButton value={address} iconOnly size="xs" />
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-[0.6rem] leading-relaxed text-faint">
                  Proposed addresses do not grant voting rights. Eligibility
                  must be confirmed before voting.
                </p>
              </SectionCard>
            </Reveal>
          ) : null}
        </div>
      </div>

      <Modal
        open={Boolean(lightbox)}
        onClose={() => setLightbox(null)}
        title={lightbox?.name || 'Project evidence'}
        description="Local evidence preview. This image is not a permanent on-chain record."
        size="lg"
      >
        {lightbox ? (
          <div className="space-y-3">
            <img
              src={lightbox.preview}
              alt={lightbox.name}
              className="max-h-[65vh] w-full rounded-2xl object-contain"
            />
            {lightbox.hash ? (
              <p className="break-all font-mono text-[0.6rem] text-faint">
                SHA-256: {lightbox.hash}
              </p>
            ) : (
              <p className="text-[0.65rem] text-muted">
                {isLocal
                  ? 'No content hash was recorded for this file.'
                  : 'Sample preview imagery — no content hash is attached.'}
              </p>
            )}
            <a
              href={lightbox.preview}
              target="_blank"
              rel="noreferrer"
              className={buttonStyles({ variant: 'outline', size: 'sm' })}
            >
              Open image
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>
          </div>
        ) : null}
      </Modal>
    </PageContainer>
  )
}

export default ProjectDetails
