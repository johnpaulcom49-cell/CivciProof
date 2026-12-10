import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  Compass,
  FilePenLine,
  FolderKanban,
  HandCoins,
  Info,
  Search,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react'
import { Badge } from '@/components/common/Badge'
import { buttonStyles } from '@/components/common/Button'
import { EmptyState } from '@/components/common/EmptyState'
import { Input } from '@/components/common/FormField'
import { PageContainer } from '@/components/layout/PageContainer'
import { PageHeader } from '@/components/layout/PageHeader'
import { ProjectCard } from '@/components/projects/ProjectCard'
import {
  Reveal,
  StaggerGroup,
  StaggerItem,
} from '@/components/motion/MotionPrimitives'
import {
  DEMO_DATA_NOTICE,
  demoProjects,
  demoStats,
  searchDemoProjects,
} from '@/data/demoProjects'
import {
  isEscrowConfigured,
  readProjects,
} from '@/services/escrow'
import { listLocalProjects, subscribeToProjects } from '@/services/projects'
import { isApiConfigured, projectsApi } from '@/services/api'
import { mapApiProject } from '@/services/backendProjects'
import { formatInteger } from '@/utils/format'
import { cn } from '@/utils/cn'

const categories = ['All', 'Water & boreholes', 'Energy & electrical', 'Public facilities']

const overallPercent = Math.round(
  (demoStats.totalContributed / demoStats.totalTarget) * 100,
)

function RegistrySummary({ className }) {
  return (
    <div
      className={cn(
        'relative flex h-full flex-col overflow-hidden rounded-3xl bg-pine-950 p-6 text-white shadow-panel',
        className,
      )}
    >
      <div
        className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-brand-400/10 blur-2xl"
        aria-hidden="true"
      />
      <div className="relative flex items-start justify-between gap-3">
        <div>
          <p className="type-eyebrow text-white/35">Registry snapshot</p>
          <p className="mt-1.5 font-display text-lg font-bold tracking-[-0.03em]">
            Four sample communities
          </p>
        </div>
        <Badge variant="darkBrand" size="xs">
          Demo
        </Badge>
      </div>

      <div className="relative mt-5">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="font-display text-[1.7rem] font-bold leading-none tracking-[-0.035em]">
              {formatInteger(demoStats.totalContributed)}
              <span className="ml-1.5 text-xs font-semibold text-white/45">
                tUSD8
              </span>
            </p>
            <p className="mt-1.5 text-[0.65rem] text-white/40">
              raised of {formatInteger(demoStats.totalTarget)} sample goal
            </p>
          </div>
          <p className="font-display text-2xl font-bold text-lime-300">
            {overallPercent}%
          </p>
        </div>
        <div
          className="mt-3 h-2 overflow-hidden rounded-full bg-white/10"
          role="progressbar"
          aria-label="Sample registry funding progress"
          aria-valuenow={overallPercent}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-brand-400 via-lime-400 to-lime-300"
            style={{ width: `${overallPercent}%` }}
          />
        </div>
      </div>

      <div className="relative mt-5 grid grid-cols-3 gap-2 border-t border-white/8 pt-4 text-center">
        <div>
          <p className="font-display text-lg font-bold">
            {demoStats.totalProjects}
          </p>
          <p className="mt-0.5 text-[0.56rem] uppercase tracking-[0.12em] text-white/35">
            Projects
          </p>
        </div>
        <div>
          <p className="font-display text-lg font-bold text-info-100">
            {demoStats.awaitingVerification}
          </p>
          <p className="mt-0.5 text-[0.56rem] uppercase tracking-[0.12em] text-white/35">
            In review
          </p>
        </div>
        <div>
          <p className="font-display text-lg font-bold text-lime-300">
            {demoStats.completed}
          </p>
          <p className="mt-0.5 text-[0.56rem] uppercase tracking-[0.12em] text-white/35">
            Completed
          </p>
        </div>
      </div>

      <div className="relative mt-auto flex flex-col gap-2 pt-4">
        <p className="flex items-start gap-1.5 text-[0.62rem] leading-relaxed text-white/35">
          <Info className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
          Illustrative sample portfolio — not an on-chain registry.
        </p>
        <span className="inline-flex items-center gap-4 text-[0.6rem] text-white/30">
          <span className="inline-flex items-center gap-1.5">
            <FolderKanban className="size-3" aria-hidden="true" />
            {demoStats.totalProjects} listings
          </span>
          <span className="inline-flex items-center gap-1.5">
            <HandCoins className="size-3" aria-hidden="true" />
            Escrow preview
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="size-3" aria-hidden="true" />
            Human review
          </span>
        </span>
      </div>
    </div>
  )
}

function BackendProjectsSection() {
  const [state, setState] = useState({ status: 'idle', projects: [], error: '' })

  useEffect(() => {
    if (!isApiConfigured) return undefined
    let active = true
    projectsApi
      .list({ limit: 12, sort: 'newest' })
      .then((data) => {
        if (!active) return
        setState({
          status: 'ready',
          projects: (data?.items || []).map(mapApiProject),
          error: '',
        })
      })
      .catch((error) => {
        if (active) {
          setState({
            status: 'error',
            projects: [],
            error: error?.message || 'Saved projects could not be loaded.',
          })
        }
      })
    return () => {
      active = false
    }
  }, [])

  if (!isApiConfigured) return null
  if (state.status === 'ready' && !state.projects.length) return null

  return (
    <section className="mb-6">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="type-eyebrow text-brand-700">Saved records</p>
          <h2 className="mt-1 font-display text-lg font-bold tracking-[-0.03em] text-ink">
            Projects in the CivicProof database
          </h2>
        </div>
        <Badge variant="lime" size="xs" dot>
          PostgreSQL · API reads
        </Badge>
      </div>
      {state.status === 'idle' ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label="Loading saved projects">
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              className="h-64 animate-pulse rounded-3xl border border-line bg-surface-raised"
            />
          ))}
        </div>
      ) : state.status === 'error' ? (
        <p className="rounded-2xl border border-danger-100 bg-danger-50 px-4 py-3 text-[0.72rem] leading-relaxed text-danger-600">
          {state.error}
        </p>
      ) : (
        <StaggerGroup className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {state.projects.map((project) => (
            <StaggerItem key={project.backendId} className="h-full">
              <ProjectCard project={project} className="h-full" />
            </StaggerItem>
          ))}
        </StaggerGroup>
      )}
    </section>
  )
}

export function DiscoverProjects() {
  const [searchParams, setSearchParams] = useSearchParams()
  const query = searchParams.get('q') || ''
  const [term, setTerm] = useState(query)
  const [category, setCategory] = useState('All')
  const [syncedQuery, setSyncedQuery] = useState(query)
  const [localDrafts, setLocalDrafts] = useState(() => listLocalProjects())
  const [chainProjects, setChainProjects] = useState([])
  const [chainStatus, setChainStatus] = useState(
    isEscrowConfigured ? 'loading' : 'unconfigured',
  )

  useEffect(() => {
    return subscribeToProjects(() => setLocalDrafts(listLocalProjects()))
  }, [])

  useEffect(() => {
    if (!isEscrowConfigured) return undefined

    let active = true
    readProjects()
      .then((projects) => {
        if (!active) return
        setChainProjects(projects)
        setChainStatus('ready')
      })
      .catch(() => {
        if (!active) return
        setChainProjects([])
        setChainStatus('error')
      })

    return () => {
      active = false
    }
  }, [])

  const liveResults = useMemo(() => {
    if (!term.trim()) return chainProjects
    const needle = term.trim().toLowerCase()
    return chainProjects.filter((project) =>
      [project.name, project.community, project.location, project.category]
        .join(' ')
        .toLowerCase()
        .includes(needle),
    )
  }, [chainProjects, term])

  if (query !== syncedQuery) {
    setSyncedQuery(query)
    setTerm(query)
  }

  const results = useMemo(() => {
    const searched = searchDemoProjects(term)
    if (category === 'All') return searched
    return searched.filter((project) => project.category === category)
  }, [term, category])

  const resetFilters = () => {
    setTerm('')
    setCategory('All')
    if (query) setSearchParams({}, { replace: true })
  }

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Project registry"
        title="Discover projects"
        description="A preview of community infrastructure proposals across water, energy and public facilities. Every listing on this page is clearly labelled sample data for interface development."
        actions={
          <>
            {localDrafts.length ? (
              <Link
                to="/create-project"
                className={buttonStyles({ variant: 'outline', size: 'md' })}
              >
                <FilePenLine className="size-3.5" aria-hidden="true" />
                {localDrafts.length} local draft
                {localDrafts.length === 1 ? '' : 's'}
              </Link>
            ) : null}
            <Badge variant="lime" dot>
              Demo registry
            </Badge>
            <Link
              to="/create-project"
              className={buttonStyles({ variant: 'primary', size: 'md' })}
            >
              Create project
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </>
        }
      />

      <Reveal className="mb-5 flex items-start gap-3 rounded-2xl border border-lime-300/70 bg-lime-100/55 px-4 py-3.5">
        <Info
          className="mt-0.5 size-4 shrink-0 text-lime-600"
          aria-hidden="true"
        />
        <p className="text-[0.72rem] leading-relaxed text-lime-600">
          <span className="font-semibold">Preview listings.</span>{' '}
          {DEMO_DATA_NOTICE} Real projects will resolve from the deployed
          registry contract.
        </p>
      </Reveal>

      {localDrafts.length ? (
        <Reveal className="mb-5 flex flex-col gap-3 rounded-2xl border border-brand-100 bg-mint/60 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <FilePenLine
              className="mt-0.5 size-4 shrink-0 text-brand-700"
              aria-hidden="true"
            />
            <p className="text-[0.72rem] leading-relaxed text-brand-800">
              <span className="font-semibold">
                {localDrafts.length} local draft
                {localDrafts.length === 1 ? '' : 's'} saved in this browser.
              </span>{' '}
              Drafts are managed separately from the sample registry and are not
              shown as on-chain projects.
            </p>
          </div>
          <Link
            to="/create-project"
            className={buttonStyles({ variant: 'outline', size: 'sm' })}
          >
            Manage drafts
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </Reveal>
      ) : null}

      {isEscrowConfigured ? (
        <section className="mb-6">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="type-eyebrow text-brand-700">Live registry</p>
              <h2 className="mt-1 font-display text-lg font-bold tracking-[-0.03em] text-ink">
                Projects held in escrow
              </h2>
            </div>
            <Badge variant="success" size="xs" dot>
              QDay Aevum · contract reads
            </Badge>
          </div>

          {chainStatus === 'loading' ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {[0, 1, 2].map((index) => (
                <div
                  key={index}
                  className="h-64 animate-pulse rounded-3xl border border-line bg-surface-raised"
                />
              ))}
            </div>
          ) : chainStatus === 'error' ? (
            <p className="rounded-2xl border border-danger-100 bg-danger-50 px-4 py-3 text-[0.72rem] leading-relaxed text-danger-600">
              The escrow contract could not be read. Check the configured
              address and network connection.
            </p>
          ) : liveResults.length ? (
            <StaggerGroup className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {liveResults.map((project) => (
                <StaggerItem key={project.id} className="h-full">
                  <ProjectCard project={project} className="h-full" />
                </StaggerItem>
              ))}
            </StaggerGroup>
          ) : (
            <p className="rounded-2xl border border-line bg-surface px-4 py-3 text-[0.72rem] leading-relaxed text-muted">
              {chainProjects.length
                ? 'No live projects match this search.'
                : 'No projects have been published to the escrow contract yet. Use Create project to publish the first one.'}
            </p>
          )}
        </section>
      ) : null}

      <BackendProjectsSection />

      <div className="rounded-3xl border border-line bg-surface p-4 shadow-soft sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <Input
            type="search"
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            placeholder="Search by project, community or location…"
            icon={Search}
            aria-label="Filter sample projects"
            className="lg:max-w-md"
          />
          <div className="flex items-center gap-2 text-xs text-muted">
            <SlidersHorizontal className="size-3.5 text-faint" aria-hidden="true" />
            <span>
              <span className="font-semibold text-ink">{results.length}</span> of{' '}
              {demoProjects.length} sample projects
            </span>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {categories.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setCategory(item)}
              className={cn(
                'rounded-full border px-3 py-1.5 text-[0.68rem] font-semibold transition',
                category === item
                  ? 'border-brand-800 bg-brand-800 text-white'
                  : 'border-line bg-surface text-muted hover:border-brand-200 hover:bg-mint hover:text-brand-800',
              )}
              aria-pressed={category === item}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {results.length ? (
        <StaggerGroup className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {results.map((project) => (
            <StaggerItem key={project.id} className="h-full">
              <ProjectCard project={project} className="h-full" />
            </StaggerItem>
          ))}
          {results.length === demoProjects.length && !term.trim() && category === 'All' ? (
            <StaggerItem className="h-full md:col-span-2 xl:col-span-2">
              <RegistrySummary className="h-full" />
            </StaggerItem>
          ) : null}
        </StaggerGroup>
      ) : (
        <div className="mt-5">
          <EmptyState
            icon={Compass}
            eyebrow="No matching preview"
            title="No sample projects match those filters"
            description="Try a different community, location or category. Only the four labelled demo projects are available in this preview build."
            action={
              <button
                type="button"
                onClick={resetFilters}
                className={buttonStyles({ variant: 'primary', size: 'md' })}
              >
                Reset filters
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </button>
            }
          />
        </div>
      )}

      <Reveal className="mt-8 flex flex-col items-start justify-between gap-3 rounded-2xl border border-line bg-surface/70 px-4 py-3.5 sm:flex-row sm:items-center sm:px-5">
        <p className="text-[0.7rem] leading-relaxed text-muted">
          <span className="font-semibold text-ink">Sample listings below.</span>{' '}
          Only the projects in the live registry section are contract-backed.
          The four preview projects demonstrate layout only and do not represent
          deployed contracts or real funding.
        </p>
        <Link
          to="/settings"
          className={buttonStyles({ variant: 'ghost', size: 'sm' })}
        >
          View network settings
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </Reveal>
    </PageContainer>
  )
}

export default DiscoverProjects
