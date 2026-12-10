import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  ClipboardCheck,
  Eye,
  FileSearch,
  Gavel,
  RefreshCw,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { Badge } from '@/components/common/Badge'
import { Button, buttonStyles } from '@/components/common/Button'
import { Card } from '@/components/common/Card'
import { EmptyState } from '@/components/common/EmptyState'
import { PageContainer } from '@/components/layout/PageContainer'
import { PageHeader } from '@/components/layout/PageHeader'
import { Reveal } from '@/components/motion/MotionPrimitives'
import { VerificationReviewCard } from '@/components/verification/VerificationReviewCard'
import { useWallet } from '@/context/WalletContext'
import { formatTokenAmount, shortenAddress } from '@/utils/format'
import {
  isEscrowConfigured,
  readVerificationCases,
} from '@/services/escrow'

const STATE = {
  AwaitingCompletion: 2,
  UnderVerification: 3,
  ChallengePeriod: 4,
  Disputed: 5,
  Completed: 6,
  Refundable: 7,
}

const FILTERS = [
  { value: 'open', label: 'Open cases' },
  { value: 'awaiting', label: 'Awaiting completion' },
  { value: 'review', label: 'Under verification' },
  { value: 'challenge', label: 'Challenge period' },
  { value: 'disputed', label: 'Disputed' },
  { value: 'resolved', label: 'Resolved' },
]

const caseIncludes = [
  'The project brief and agreed release conditions',
  'Contractor submissions, before-and-after photographs and documents',
  'The reviewer quorum required for a decision',
  'An on-chain record of every verification action',
]

const principles = [
  {
    title: 'Conditions first',
    text: 'Reviewers check the project against the conditions agreed before funding opened.',
    icon: ClipboardCheck,
  },
  {
    title: 'More than one voice',
    text: 'Release decisions are designed around a reviewer group, not a single admin key.',
    icon: Users,
  },
  {
    title: 'Evidence is not proof',
    text: 'Photos and documents support review. They do not independently certify work quality.',
    icon: Eye,
  },
]

function matchesFilter(project, filter) {
  if (filter === 'open') {
    return [
      STATE.AwaitingCompletion,
      STATE.UnderVerification,
      STATE.ChallengePeriod,
      STATE.Disputed,
    ].includes(project.state)
  }
  if (filter === 'awaiting') return project.state === STATE.AwaitingCompletion
  if (filter === 'review') return project.state === STATE.UnderVerification
  if (filter === 'challenge') return project.state === STATE.ChallengePeriod
  if (filter === 'disputed') return project.state === STATE.Disputed
  if (filter === 'resolved') {
    return [STATE.Completed, STATE.Refundable].includes(project.state)
  }
  return true
}

function Metric({ label, value, tone = 'ink' }) {
  const tones = {
    ink: 'text-ink',
    brand: 'text-brand-700',
    warning: 'text-warning-600',
    danger: 'text-danger-600',
  }
  return (
    <div className="rounded-2xl border border-line bg-surface p-4 shadow-soft">
      <p className="text-[0.56rem] font-bold uppercase tracking-[0.13em] text-faint">
        {label}
      </p>
      <p className={`mt-1.5 font-display text-xl font-bold ${tones[tone]}`}>
        {value}
      </p>
    </div>
  )
}

export function VerificationCenter() {
  const wallet = useWallet()
  const [result, setResult] = useState({
    status: isEscrowConfigured ? 'idle' : 'unconfigured',
    cases: [],
    error: '',
  })
  const [refreshKey, setRefreshKey] = useState(0)
  const [filter, setFilter] = useState('open')

  useEffect(() => {
    if (!isEscrowConfigured) return undefined

    let active = true
    readVerificationCases()
      .then((cases) => {
        if (!active) return
        setResult({ status: 'ready', cases, error: '' })
      })
      .catch((error) => {
        if (!active) return
        setResult({
          status: 'error',
          cases: [],
          error:
            error?.shortMessage ||
            error?.message ||
            'Verification cases could not be read.',
        })
      })

    return () => {
      active = false
    }
  }, [refreshKey])

  const status = !isEscrowConfigured
    ? 'unconfigured'
    : result.status === 'idle'
      ? 'loading'
      : result.status
  const cases = result.cases

  const counts = useMemo(() => {
    const open = cases.filter((project) => matchesFilter(project, 'open')).length
    const review = cases.filter(
      (project) => project.state === STATE.UnderVerification,
    ).length
    const disputed = cases.filter(
      (project) => project.state === STATE.Disputed,
    ).length
    const challenge = cases.filter(
      (project) => project.state === STATE.ChallengePeriod,
    ).length
    const refundable = cases.filter(
      (project) => project.state === STATE.Refundable,
    ).length
    const held = cases
      .filter((project) =>
        [
          STATE.AwaitingCompletion,
          STATE.UnderVerification,
          STATE.ChallengePeriod,
          STATE.Disputed,
        ].includes(project.state),
      )
      .reduce((sum, project) => sum + Number(project.raised || 0), 0)
    return { open, review, disputed, challenge, refundable, held }
  }, [cases])

  const filtered = useMemo(
    () => cases.filter((project) => matchesFilter(project, filter)),
    [cases, filter],
  )

  const assignedCases = useMemo(() => {
    const address = wallet.address?.toLowerCase()
    if (!address) return []
    return cases.filter(
      (project) =>
        project.verifierAddresses
          .map((item) => item.toLowerCase())
          .includes(address) &&
        [STATE.UnderVerification, STATE.ChallengePeriod, STATE.Disputed].includes(
          project.state,
        ),
    )
  }, [cases, wallet.address])

  const refresh = () => setRefreshKey((value) => value + 1)

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Reviewer workspace"
        title="Verification and dispute centre"
        description="Inspect completion evidence, record verifier decisions, follow disputes and release or refund escrow according to the contract's published rules."
        meta={
          <span className="inline-flex flex-wrap items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-[0.68rem] text-muted">
            <Users className="size-3.5 text-brand-600" aria-hidden="true" />
            Reviewer wallet
            <span className="font-mono text-ink-soft">
              {shortenAddress(wallet.address, 6, 4)}
            </span>
          </span>
        }
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={refresh}
              disabled={status === 'loading'}
            >
              <RefreshCw
                className={`size-3.5 ${status === 'loading' ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              Refresh
            </Button>
            {isEscrowConfigured ? (
              <Badge variant="gold" dot>
                Live contract cases
              </Badge>
            ) : (
              <Badge variant="warning" dot>
                Contract not configured
              </Badge>
            )}
          </>
        }
      />

      <Reveal className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <div className="relative overflow-hidden rounded-3xl bg-pine-950 p-6 text-white shadow-panel sm:p-8">
          <div className="absolute inset-0 hero-glow opacity-80" aria-hidden="true" />
          <div className="absolute inset-0 bg-grid-fine opacity-35" aria-hidden="true" />
          <div className="relative">
            <Badge variant="darkBrand" size="sm" dot>
              Community verification
            </Badge>
            <h2 className="mt-4 max-w-lg font-display text-2xl font-bold tracking-[-0.03em] sm:text-[2rem]">
              A release is a decision, not a default.
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/50">
              Verification members compare what was promised with what was
              delivered. Their decision unlocks the next contract action — and
              leaves a permanent trail of who approved it.
            </p>

            <div className="mt-6 grid gap-2.5 sm:grid-cols-3">
              {[
                { label: 'Review', value: 'Evidence + conditions', icon: FileSearch },
                { label: 'Confirm', value: 'Reviewer quorum', icon: Users },
                { label: 'Release', value: 'Contract action', icon: BadgeCheck },
              ].map((item) => {
                const Icon = item.icon
                return (
                  <div
                    key={item.label}
                    className="rounded-xl border border-white/8 bg-white/[0.045] p-3"
                  >
                    <Icon className="size-3.5 text-brand-300" aria-hidden="true" />
                    <p className="mt-2 text-[0.56rem] font-semibold uppercase tracking-[0.16em] text-white/30">
                      {item.label}
                    </p>
                    <p className="mt-0.5 text-[0.7rem] font-medium text-white/80">
                      {item.value}
                    </p>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        <Card className="p-5 sm:p-6" interactive>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="type-eyebrow text-faint">Case file</p>
              <h2 className="mt-1.5 font-display text-xl font-bold tracking-[-0.03em] text-ink">
                What a case includes
              </h2>
            </div>
            <span className="grid size-9 place-items-center rounded-xl bg-mint text-brand-700">
              <ShieldCheck className="size-4" aria-hidden="true" />
            </span>
          </div>
          <ul className="mt-4 space-y-3">
            {caseIncludes.map((item) => (
              <li key={item} className="flex gap-2.5">
                <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border border-brand-200 bg-brand-50">
                  <BadgeCheck className="size-2.5 text-brand-700" aria-hidden="true" />
                </span>
                <span className="text-xs leading-relaxed text-ink-soft">
                  {item}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-5 flex gap-2.5 rounded-xl border border-lime-300/70 bg-lime-100/55 p-3.5">
            <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-lime-600" aria-hidden="true" />
            <p className="text-[0.67rem] leading-relaxed text-lime-600">
              Uploaded photographs can be staged, incomplete or misleading. They
              support a human review; they do not independently prove physical
              work quality.
            </p>
          </div>
        </Card>
      </Reveal>

      {isEscrowConfigured ? (
        <Reveal className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <Metric label="Open cases" value={counts.open} />
          <Metric label="Under verification" value={counts.review} tone="brand" />
          <Metric label="Challenge period" value={counts.challenge} tone="warning" />
          <Metric label="Disputed" value={counts.disputed} tone="danger" />
        </Reveal>
      ) : null}

      {assignedCases.length ? (
        <Reveal className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-brand-100 bg-mint/40 px-4 py-3">
          <p className="text-[0.7rem] leading-relaxed text-brand-800">
            <span className="font-semibold">
              {assignedCases.length} case
              {assignedCases.length === 1 ? '' : 's'} assigned to this wallet.
            </span>{' '}
            Voting controls appear only on cases where your address is a
            registered verifier.
          </p>
          <span className="text-[0.62rem] text-brand-700">
            {formatTokenAmount(counts.held, { maximumFractionDigits: 2 })} tUSD8
            held in open escrows
          </span>
        </Reveal>
      ) : null}

      <Reveal className="mt-4">
        <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-3.5 shadow-soft sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {FILTERS.map((item) => {
              const count =
                item.value === 'open'
                  ? counts.open
                  : item.value === 'review'
                    ? counts.review
                    : item.value === 'challenge'
                      ? counts.challenge
                      : item.value === 'disputed'
                        ? counts.disputed
                        : item.value === 'awaiting'
                          ? cases.filter(
                              (project) =>
                                project.state === STATE.AwaitingCompletion,
                            ).length
                          : cases.filter(
                              (project) =>
                                project.state === STATE.Completed ||
                                project.state === STATE.Refundable,
                            ).length
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setFilter(item.value)}
                  aria-pressed={filter === item.value}
                  className={
                    filter === item.value
                      ? 'rounded-full border border-brand-800 bg-brand-800 px-3 py-1.5 text-[0.66rem] font-semibold text-white'
                      : 'rounded-full border border-line bg-surface px-3 py-1.5 text-[0.66rem] font-semibold text-muted transition hover:border-brand-200 hover:bg-mint hover:text-brand-800'
                  }
                >
                  {item.label}
                  <span className="ml-1.5 opacity-60">{count}</span>
                </button>
              )
            })}
          </div>
          <p className="text-[0.62rem] text-faint">
            {filtered.length} shown · {cases.length} contract case
            {cases.length === 1 ? '' : 's'}
          </p>
        </div>
      </Reveal>

      <div className="mt-4 space-y-4">
        {status === 'unconfigured' ? (
          <EmptyState
            icon={ShieldCheck}
            eyebrow="Contract not configured"
            title="No verification cases can be read"
            description="Add VITE_CIVICPROOF_CONTRACT_ADDRESS to this build and connect the reviewer wallet. No demo cases or simulated approvals are shown."
            action={
              <Link
                to="/settings"
                className={buttonStyles({ variant: 'primary', size: 'md' })}
              >
                Network settings
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            }
          />
        ) : status === 'loading' ? (
          <div className="space-y-4">
            {[0, 1].map((index) => (
              <div
                key={index}
                className="h-80 animate-pulse rounded-3xl border border-line bg-surface-raised"
              />
            ))}
          </div>
        ) : status === 'error' ? (
          <p className="rounded-2xl border border-danger-100 bg-danger-50 px-4 py-3 text-[0.72rem] leading-relaxed text-danger-600">
            {result.error ||
              'Verification cases could not be read from the escrow contract.'}
          </p>
        ) : filtered.length ? (
          filtered.map((project) => (
            <VerificationReviewCard
              key={project.id}
              project={project}
              onChanged={refresh}
            />
          ))
        ) : (
          <EmptyState
            icon={ClipboardCheck}
            eyebrow={
              cases.length ? 'Nothing in this filter' : 'No verification cases'
            }
            title={
              cases.length
                ? 'No cases match this view'
                : 'No projects are awaiting verification'
            }
            description={
              cases.length
                ? 'Choose another case filter. The contract remains the source of truth for every state.'
                : 'Cases appear after a real project reaches completion or verification on QDay Aevum. Nothing here is simulated.'
            }
            action={
              <>
                <Link
                  to="/projects"
                  className={buttonStyles({ variant: 'primary', size: 'md' })}
                >
                  Browse projects
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
                <Link
                  to="/refunds"
                  className={buttonStyles({ variant: 'outline', size: 'md' })}
                >
                  Refund centre
                </Link>
              </>
            }
          />
        )}
      </div>

      <Reveal as="section" className="mt-5 grid gap-3.5 sm:grid-cols-3">
        {principles.map((principle) => {
          const Icon = principle.icon
          return (
            <div
              key={principle.title}
              className="h-full rounded-2xl border border-line bg-surface p-4 shadow-soft transition-[border-color,box-shadow] duration-300 hover:border-brand-200 hover:shadow-lift"
            >
              <span className="grid size-8 place-items-center rounded-lg bg-mint text-brand-700">
                <Icon className="size-3.5" aria-hidden="true" />
              </span>
              <h3 className="mt-3 text-xs font-semibold text-ink">
                {principle.title}
              </h3>
              <p className="mt-1 text-[0.68rem] leading-relaxed text-muted">
                {principle.text}
              </p>
            </div>
          )
        })}
      </Reveal>

      <Reveal className="mt-4 flex items-start gap-2.5 rounded-2xl border border-line bg-surface/70 px-4 py-3">
        <Gavel className="mt-0.5 size-3.5 shrink-0 text-faint" aria-hidden="true" />
        <p className="text-[0.64rem] leading-relaxed text-muted">
          Payment cannot be released while an unresolved dispute is active. The
          named resolver either releases the escrow or opens refunds, and every
          decision is recorded on-chain.
        </p>
      </Reveal>
    </PageContainer>
  )
}

export default VerificationCenter
