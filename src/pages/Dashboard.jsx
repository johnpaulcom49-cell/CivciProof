import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  CalendarDays,
  FolderKanban,
  HandCoins,
  Info,
  Radio,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import appConfig from '@/config/env'
import { Badge } from '@/components/common/Badge'
import { SectionHeader } from '@/components/common/SectionHeader'
import { StatCard } from '@/components/common/StatCard'
import { buttonStyles } from '@/components/common/Button'
import { PageContainer } from '@/components/layout/PageContainer'
import { useNetwork } from '@/context/NetworkContext'
import { Reveal, StaggerGroup, StaggerItem } from '@/components/motion/MotionPrimitives'
import { ProjectCard } from '@/components/projects/ProjectCard'
import { QuickActions } from '@/components/dashboard/QuickActions'
import { FeaturedProject } from '@/components/dashboard/FeaturedProject'
import { ContributionsList } from '@/components/dashboard/ContributionsList'
import { FundingOverview } from '@/components/dashboard/FundingOverview'
import { ActivityFeed } from '@/components/dashboard/ActivityFeed'
import { TransactionActivity } from '@/components/dashboard/TransactionActivity'
import {
  DEMO_DATA_NOTICE,
  demoProjects,
  demoStats,
  featuredProject,
} from '@/data/demoProjects'
import { formatInteger, formatTokenAmount } from '@/utils/format'
import { useWallet } from '@/context/WalletContext'
import { isApiConfigured, usersApi } from '@/services/api'

const overallPercent = Math.round(
  (demoStats.totalContributed / demoStats.totalTarget) * 100,
)

const recentProjects = [...demoProjects]
  .filter((project) => project.id !== featuredProject.id)
  .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  .slice(0, 3)

function DemoNotice() {
  return (
    <Reveal className="mb-4 flex items-start gap-3 rounded-2xl border border-lime-300/70 bg-lime-100/55 px-4 py-3">
      <Info
        className="mt-0.5 size-4 shrink-0 text-lime-600"
        aria-hidden="true"
      />
      <p className="text-[0.72rem] leading-relaxed text-lime-600">
        <span className="font-semibold">Demo preview.</span> {DEMO_DATA_NOTICE}{' '}
        The block height and any wallet balances remain live QDay Aevum Testnet
        reads.
      </p>
    </Reveal>
  )
}

function WelcomeHero() {
  const network = useNetwork()
  const blockNumber = network.snapshot?.blockNumber

  return (
    <section className="relative overflow-hidden rounded-[2rem] bg-pine-950 text-white shadow-panel">
      <div className="absolute inset-0 hero-glow" aria-hidden="true" />
      <div
        className="absolute inset-0 bg-grid-fine opacity-40 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]"
        aria-hidden="true"
      />
      <div
        className="absolute -right-32 -top-32 size-[28rem] rounded-full border border-white/[0.06]"
        aria-hidden="true"
      />
      <div
        className="absolute -right-20 -top-20 size-[20rem] rounded-full border border-white/[0.05]"
        aria-hidden="true"
      />

      <div className="relative grid gap-8 p-6 sm:p-9 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:p-11">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-lime-300/20 bg-lime-400/10 px-3 py-1.5 text-[0.63rem] font-semibold uppercase tracking-[0.15em] text-lime-300">
            <Sparkles className="size-3" aria-hidden="true" />
            Demo workspace · sample data
          </div>

          <h1 className="type-display mt-5 max-w-2xl">
            Welcome to{' '}
            <span className="text-lime-300">CivicProof</span>
          </h1>

          <p className="mt-5 max-w-xl text-sm leading-relaxed text-white/55 sm:text-[0.98rem]">
            Together, we can fund and verify the infrastructure our communities
            depend on.
          </p>

          <div className="mt-7 flex flex-wrap gap-2.5">
            <Link
              to="/projects"
              className={buttonStyles({ variant: 'lime', size: 'lg' })}
            >
              Explore projects
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              to="/create-project"
              className={buttonStyles({ variant: 'dark', size: 'lg' })}
            >
              Create a project
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap gap-x-5 gap-y-2.5 border-t border-white/8 pt-5 text-[0.67rem] text-white/40">
            <span className="inline-flex items-center gap-1.5">
              <FolderKanban
                className="size-3.5 text-lime-300/70"
                aria-hidden="true"
              />
              {demoStats.totalProjects} sample projects
            </span>
            <span className="inline-flex items-center gap-1.5">
              <HandCoins
                className="size-3.5 text-lime-300/70"
                aria-hidden="true"
              />
              {formatInteger(demoStats.totalContributed)} tUSD8 contributed
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Radio
                className="size-3.5 text-lime-300/70"
                aria-hidden="true"
              />
              Latest block{' '}
              {blockNumber
                ? formatInteger(blockNumber)
                : network.status === 'error'
                  ? 'unavailable'
                  : 'reading…'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck
                className="size-3.5 text-lime-300/70"
                aria-hidden="true"
              />
              {appConfig.chain.shortName} testnet · live
            </span>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-white/[0.045] p-5 backdrop-blur-md panel-ring">
          <div
            className="pointer-events-none absolute -right-16 -top-16 size-40 rounded-full bg-brand-400/10 blur-2xl"
            aria-hidden="true"
          />
          <div className="relative flex items-start justify-between gap-3">
            <div>
              <p className="type-eyebrow text-white/35">Funding snapshot</p>
              <p className="mt-1 font-display text-sm font-bold text-white">
                Community progress
              </p>
            </div>
            <Badge variant="darkBrand" size="xs">
              Demo
            </Badge>
          </div>

          <div className="relative mt-5">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="type-metric text-white">
                  {formatInteger(demoStats.totalContributed)}
                </p>
                <p className="mt-1 text-[0.65rem] text-white/40">
                  tUSD8 raised of {formatInteger(demoStats.totalTarget)} goal
                </p>
              </div>
              <p className="pb-1 font-display text-2xl font-bold text-lime-300">
                {overallPercent}%
              </p>
            </div>
            <div
              className="mt-4 h-2 overflow-hidden rounded-full bg-white/10"
              role="progressbar"
              aria-label="Demo funding progress"
              aria-valuenow={overallPercent}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-brand-400 via-lime-400 to-lime-300 transition-[width] duration-700 ease-out"
                style={{ width: `${overallPercent}%` }}
              />
            </div>
          </div>

          <div className="relative mt-5 grid grid-cols-3 gap-2 border-t border-white/8 pt-4 text-center">
            <div>
              <p className="font-display text-lg font-bold text-white">
                {demoStats.activeFunding}
              </p>
              <p className="mt-0.5 text-[0.58rem] uppercase tracking-[0.12em] text-white/35">
                Funding
              </p>
            </div>
            <div>
              <p className="font-display text-lg font-bold text-info-100">
                {demoStats.awaitingVerification}
              </p>
              <p className="mt-0.5 text-[0.58rem] uppercase tracking-[0.12em] text-white/35">
                Review
              </p>
            </div>
            <div>
              <p className="font-display text-lg font-bold text-lime-300">
                {demoStats.completed}
              </p>
              <p className="mt-0.5 text-[0.58rem] uppercase tracking-[0.12em] text-white/35">
                Completed
              </p>
            </div>
          </div>

          <p className="relative mt-4 flex items-center gap-1.5 text-[0.6rem] text-white/30">
            <Info className="size-3" aria-hidden="true" />
            Illustrative sample portfolio, not an on-chain balance.
          </p>
        </div>
      </div>
    </section>
  )
}

export function Dashboard() {
  const wallet = useWallet()
  const [overview, setOverview] = useState(null)

  const backendUserId = wallet.backendUser?.id
  useEffect(() => {
    if (!isApiConfigured || !backendUserId) return undefined
    let active = true
    usersApi
      .overview()
      .then((data) => {
        if (active) setOverview(data)
      })
      .catch(() => {
        if (active) setOverview(null)
      })
    return () => {
      active = false
    }
  }, [backendUserId])

  const live = Boolean(isApiConfigured && wallet.backendUser && overview)
  const stats = live
    ? [
        {
          label: 'My projects',
          value: formatInteger(overview.totalProjectsCreated),
          hint: 'Saved by your wallet in PostgreSQL',
          icon: FolderKanban,
        },
        {
          label: 'My confirmed contributions',
          value: formatTokenAmount(
            BigInt(overview.totalContributedBaseUnits || '0'),
            { maximumFractionDigits: 2 },
          ),
          hint: `${overview.totalContributionsMade} verified tUSD8 contribution${
            overview.totalContributionsMade === 1 ? '' : 's'
          }`,
          icon: HandCoins,
          valueClassName: 'text-[1.55rem]',
        },
        {
          label: 'Awaiting verification',
          value: formatInteger(overview.projectsAwaitingVerification),
          hint: 'Projects awaiting review involving you',
          icon: ShieldCheck,
        },
        {
          label: 'Successfully completed',
          value: formatInteger(overview.completedProjects),
          hint: 'Your projects completed on-chain',
          icon: BadgeCheck,
        },
      ]
    : [
        {
          label: 'Total community projects',
          value: formatInteger(demoStats.totalProjects),
          hint: 'Across four sample communities',
          icon: FolderKanban,
        },
        {
          label: 'Total funds contributed',
          value: formatInteger(demoStats.totalContributed),
          hint: 'tUSD8 across all sample projects',
          icon: HandCoins,
          valueClassName: 'text-[1.55rem]',
        },
        {
          label: 'Awaiting verification',
          value: formatInteger(demoStats.awaitingVerification),
          hint: 'Solar streetlights ready for review',
          icon: ShieldCheck,
        },
        {
          label: 'Successfully completed',
          value: formatInteger(demoStats.completed),
          hint: 'Health centre electricity restored',
          icon: BadgeCheck,
        },
      ]

  return (
    <PageContainer>
      <DemoNotice />
      <WelcomeHero />

      <div className="mt-8 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <p className="type-eyebrow text-brand-700">
            {live ? 'Your activity' : 'Community overview'}
          </p>
          <Badge variant={live ? 'success' : 'lime'} size="xs" dot>
            {live ? 'Live · PostgreSQL' : 'Demo data'}
          </Badge>
        </div>
        <p className="text-[0.68rem] text-muted">
          {live
            ? 'Real totals for your signed-in wallet from the backend database.'
            : 'Illustrative totals for visual development.'}
        </p>
      </div>

      <StaggerGroup
        as="section"
        className="mt-3 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
        aria-label={live ? 'Your CivicProof metrics' : 'Demo community metrics'}
        stagger={0.06}
      >
        {stats.map((stat) => (
          <StaggerItem key={stat.label} className="h-full">
            <StatCard
              label={stat.label}
              value={stat.value}
              hint={stat.hint}
              icon={stat.icon}
              className="h-full"
              valueClassName={stat.valueClassName}
            />
          </StaggerItem>
        ))}
      </StaggerGroup>

      <Reveal className="mt-8">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="type-section-title text-ink">Quick actions</h2>
          <span className="inline-flex items-center gap-1.5 text-[0.65rem] text-faint">
            <CalendarDays className="size-3" aria-hidden="true" />
            Sample workspace
          </span>
        </div>
        <QuickActions />
      </Reveal>

      <Reveal className="mt-10">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <span
                className="h-px w-5 bg-gradient-to-r from-brand-500 to-lime-400"
                aria-hidden="true"
              />
              <p className="type-eyebrow text-brand-700">Featured project</p>
              <Badge variant="lime" size="xs">
                Demo
              </Badge>
            </div>
            <h2 className="type-section-title text-ink">
              Community priority this week
            </h2>
          </div>
          <Link
            to="/projects"
            className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 transition hover:gap-1.5"
          >
            View all projects
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid gap-3.5 lg:grid-cols-[1.55fr_1fr]">
          <FeaturedProject project={featuredProject} />
          <ContributionsList />
        </div>
      </Reveal>

      <Reveal as="section" className="mt-10">
        <SectionHeader
          eyebrow="Recently created"
          title="New proposals from the community"
          action={
            <Link
              to="/projects"
              className={buttonStyles({ variant: 'outline', size: 'sm' })}
            >
              Browse all projects
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          }
        />
        <StaggerGroup className="mt-5 grid gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {recentProjects.map((project) => (
            <StaggerItem key={project.id} className="h-full">
              <ProjectCard project={project} compact className="h-full" />
            </StaggerItem>
          ))}
        </StaggerGroup>
      </Reveal>

      <Reveal className="mt-10 grid gap-3.5 lg:grid-cols-[0.95fr_1.05fr]">
        <FundingOverview />
        <ActivityFeed />
      </Reveal>

      <Reveal className="mt-3.5">
        <TransactionActivity />
      </Reveal>

      <Reveal className="mt-3.5 flex flex-col items-start justify-between gap-3 rounded-2xl border border-line bg-surface/70 px-4 py-3.5 sm:flex-row sm:items-center sm:px-5">
        <div className="flex items-start gap-2.5">
          <Badge variant="lime" size="sm" dot>
            Demo preview
          </Badge>
          <p className="text-[0.7rem] leading-relaxed text-muted">
            Sample projects, contributions and activity are clearly labelled and
            are not blockchain records. Connect a wallet to read real testnet
            balances.
          </p>
        </div>
        <Link
          to="/settings"
          className={buttonStyles({ variant: 'ghost', size: 'sm' })}
        >
          Network settings
          <ArrowUpRight className="size-3.5" aria-hidden="true" />
        </Link>
      </Reveal>
    </PageContainer>
  )
}

export default Dashboard
