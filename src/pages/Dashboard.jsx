import { Link } from 'react-router-dom'
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Blocks,
  Check,
  CircleDot,
  Coins,
  Compass,
  FileText,
  HandCoins,
  Network,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Wifi,
} from 'lucide-react'
import appConfig, { isEscrowConfigured } from '@/config/env'
import { Badge } from '@/components/common/Badge'
import { Card } from '@/components/common/Card'
import { SectionHeader } from '@/components/common/SectionHeader'
import { StatCard } from '@/components/common/StatCard'
import { buttonStyles } from '@/components/common/Button'
import { PageContainer } from '@/components/layout/PageContainer'
import { Reveal, StaggerGroup, StaggerItem } from '@/components/motion/MotionPrimitives'
import { useNetwork } from '@/context/NetworkContext'
import { shortenAddress, formatInteger } from '@/utils/format'
import { cn } from '@/utils/cn'

const steps = [
  {
    number: '01',
    title: 'Communities propose',
    description:
      'Residents publish the repair, a tUSD8 target and the conditions that must be met before money moves.',
    icon: FileText,
  },
  {
    number: '02',
    title: 'Neighbours contribute',
    description:
      'Contributions settle on QDay Aevum into a smart contract — not into a personal wallet.',
    icon: HandCoins,
  },
  {
    number: '03',
    title: 'Verification happens',
    description:
      'Community reviewers confirm the agreed conditions. Evidence supports a decision; it does not replace judgement.',
    icon: ShieldCheck,
  },
  {
    number: '04',
    title: 'Funds are released',
    description:
      'The contract pays the contractor and leaves a public record of every movement on-chain.',
    icon: BadgeCheck,
  },
]

const principles = [
  {
    title: 'Escrow, not custody',
    description:
      'CivicProof does not hold community money in a platform account. Funding rules live in a contract.',
    icon: Blocks,
  },
  {
    title: 'Conditions before cash',
    description:
      'Release rules are agreed up front, so contractors know what “done” means before work begins.',
    icon: ShieldCheck,
  },
  {
    title: 'A public paper trail',
    description:
      'Contributions, releases and verification decisions are designed to be traceable on-chain.',
    icon: CircleDot,
  },
]

function NetworkRow({ label, children, loading }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-white/8 py-2.5 last:border-b-0">
      <span className="text-[0.68rem] text-white/40">{label}</span>
      {loading ? (
        <span className="h-3.5 w-20 animate-pulse rounded bg-white/10" />
      ) : (
        <span className="text-right text-[0.72rem] font-medium text-white/80">
          {children}
        </span>
      )}
    </div>
  )
}

function LiveNetworkPanel() {
  const network = useNetwork()
  const snapshot = network.snapshot
  const loading = network.status === 'loading' && !snapshot
  const offline = network.status === 'error'

  return (
    <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-white/[0.045] p-5 backdrop-blur-md panel-ring">
      <div
        className="pointer-events-none absolute -right-16 -top-16 size-40 rounded-full bg-brand-400/10 blur-2xl"
        aria-hidden="true"
      />
      <div className="relative flex items-center justify-between gap-3">
        <div>
          <p className="text-[0.58rem] font-semibold uppercase tracking-[0.19em] text-white/35">
            Live network pulse
          </p>
          <p className="mt-1 text-sm font-semibold text-white">
            {appConfig.chain.name}
          </p>
        </div>
        <Badge
          variant={offline ? 'danger' : 'darkBrand'}
          size="sm"
          dot
          className={offline ? 'border-danger-500/30 bg-danger-500/10 text-danger-100' : ''}
        >
          {offline ? 'Offline' : loading ? 'Syncing' : 'Live'}
        </Badge>
      </div>

      <div className="relative mt-4">
        <NetworkRow label="Settlement asset" loading={loading}>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-lime-300" />
            {snapshot?.token?.symbol || appConfig.token.symbol}
          </span>
        </NetworkRow>
        <NetworkRow label="Chain ID" loading={loading}>
          {snapshot?.chainId ?? appConfig.chain.id}
        </NetworkRow>
        <NetworkRow label="Latest block" loading={loading}>
          {snapshot ? formatInteger(snapshot.blockNumber) : '—'}
        </NetworkRow>
        <NetworkRow label="Escrow contract" loading={loading}>
          {isEscrowConfigured ? (
            <span className="font-mono">
              {shortenAddress(appConfig.contracts.escrow, 6, 4)}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-lime-300">
              <span className="size-1.5 rounded-full bg-lime-400" />
              Not deployed
            </span>
          )}
        </NetworkRow>
      </div>

      {offline ? (
        <div className="relative mt-4 rounded-xl border border-danger-500/20 bg-danger-500/10 p-3">
          <p className="text-[0.68rem] leading-relaxed text-danger-100/80">
            The public RPC did not respond. Values are not simulated.
          </p>
          <button
            type="button"
            onClick={() => network.refresh()}
            className="mt-2 inline-flex items-center gap-1.5 text-[0.68rem] font-semibold text-white hover:text-brand-200"
          >
            <RefreshCw className="size-3" aria-hidden="true" />
            Retry connection
          </button>
        </div>
      ) : (
        <div className="relative mt-4 flex items-center justify-between gap-3">
          <Link
            to="/settings"
            className="inline-flex items-center gap-1 text-[0.68rem] font-semibold text-white/55 transition hover:text-white"
          >
            Network settings
            <ArrowUpRight className="size-3" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => network.refresh()}
            className="grid size-7 place-items-center rounded-lg border border-white/8 bg-white/5 text-white/40 transition hover:bg-white/10 hover:text-white"
            aria-label="Refresh network data"
          >
            <RefreshCw
              className={cn('size-3', network.status === 'loading' && 'animate-spin')}
              aria-hidden="true"
            />
          </button>
        </div>
      )}
    </div>
  )
}

export function Dashboard() {
  const network = useNetwork()
  const snapshot = network.snapshot

  return (
    <PageContainer>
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

        <div className="relative grid gap-10 p-6 sm:p-9 lg:grid-cols-[1.18fr_0.82fr] lg:items-center lg:p-11">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-lime-300/20 bg-lime-400/10 px-3 py-1.5 text-[0.63rem] font-semibold uppercase tracking-[0.15em] text-lime-300">
              <Sparkles className="size-3" aria-hidden="true" />
              Built for community infrastructure
            </div>

            <h1 className="type-display mt-5 max-w-2xl">
              Community verified.
              <br />
              <span className="text-lime-300">Transparently funded.</span>
            </h1>

            <p className="mt-5 max-w-xl text-sm leading-relaxed text-white/55 sm:text-[0.95rem]">
              Fund boreholes, water systems and essential repairs together.
              Contributions sit in smart-contract escrow until agreed
              verification conditions are satisfied — then payment is released
              on-chain.
            </p>

            <div className="mt-7 flex flex-wrap gap-2.5">
              <Link
                to="/projects"
                className={buttonStyles({
                  variant: 'lime',
                  size: 'lg',
                })}
              >
                Discover projects
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <a
                href="#how-it-works"
                className={buttonStyles({ variant: 'dark', size: 'lg' })}
              >
                See how it works
                <ArrowDown className="size-4" aria-hidden="true" />
              </a>
            </div>

            <div className="mt-8 flex flex-wrap gap-x-5 gap-y-2.5 border-t border-white/8 pt-5 text-[0.67rem] text-white/40">
              <span className="inline-flex items-center gap-1.5">
                <Network className="size-3.5 text-lime-300/70" aria-hidden="true" />
                {appConfig.chain.name}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Coins className="size-3.5 text-lime-300/70" aria-hidden="true" />
                {appConfig.token.symbol} settlement
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck
                  className="size-3.5 text-lime-300/70"
                  aria-hidden="true"
                />
                Non-custodial escrow
              </span>
            </div>
          </div>

          <LiveNetworkPanel />
        </div>
      </section>

      <StaggerGroup
        as="section"
        className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
        aria-label="Platform readiness"
        stagger={0.06}
      >
        <StaggerItem className="h-full">
          <StatCard
            label="Settlement asset"
            value={snapshot?.token?.symbol || appConfig.token.symbol}
            hint="ERC-20 stablecoin on QDay Aevum"
            icon={Coins}
            className="h-full"
          />
        </StaggerItem>
        <StaggerItem className="h-full">
          <StatCard
            label="Network"
            value={appConfig.chain.shortName}
            hint={`Chain ${snapshot?.chainId ?? appConfig.chain.id} · public testnet`}
            icon={Network}
            className="h-full"
          />
        </StaggerItem>
        <StaggerItem className="h-full">
          <StatCard
            label="Escrow contract"
            value={isEscrowConfigured ? 'Configured' : 'Not deployed'}
            hint={
              isEscrowConfigured
                ? 'Address supplied through environment config'
                : 'Arrives with the escrow build stage'
            }
            icon={ShieldCheck}
            valueClassName="text-[1.35rem]"
            className="h-full"
          />
        </StaggerItem>
        <StaggerItem className="h-full">
          <StatCard
            label="Network data"
            value={network.status === 'error' ? 'Offline' : 'Live reads'}
            hint="No simulated balances or fake transactions"
            icon={Wifi}
            className="h-full"
          />
        </StaggerItem>
      </StaggerGroup>

      <section id="how-it-works" className="mt-12 scroll-mt-24 sm:mt-16">
        <Reveal>
          <SectionHeader
            eyebrow="How CivicProof works"
            title="A funding path built on proof, not promises."
            action={
              <p className="max-w-sm text-xs leading-relaxed text-muted sm:text-right">
                Every project is designed around the same sequence: define the
                work, fund it transparently, verify it together, release it once.
              </p>
            }
          />
        </Reveal>

        <StaggerGroup className="mt-6 grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          {steps.map((step) => {
            const Icon = step.icon
            return (
              <StaggerItem key={step.number} className="h-full">
                <div className="group relative h-full overflow-hidden rounded-2xl border border-line bg-surface p-5 shadow-soft transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lift">
                  <div className="flex items-start justify-between">
                    <span className="grid size-10 place-items-center rounded-xl border border-brand-100 bg-mint text-brand-700">
                      <Icon className="size-[1.1rem]" aria-hidden="true" />
                    </span>
                    <span className="font-display text-2xl font-bold text-line-strong transition group-hover:text-brand-200">
                      {step.number}
                    </span>
                  </div>
                  <h3 className="mt-4 text-sm font-semibold text-ink">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted">
                    {step.description}
                  </p>
                </div>
              </StaggerItem>
            )
          })}
        </StaggerGroup>

        <Reveal className="mt-4 flex items-start gap-3 rounded-2xl border border-lime-300/70 bg-lime-100/55 px-4 py-3.5">
          <ShieldCheck
            className="mt-0.5 size-4 shrink-0 text-lime-600"
            aria-hidden="true"
          />
          <p className="text-[0.72rem] leading-relaxed text-lime-600">
            <span className="font-semibold">Evidence has limits.</span> Uploaded
            photographs support a community review; they do not independently
            prove physical work quality or completion. Release decisions follow
            the project&apos;s agreed verification conditions.
          </p>
        </Reveal>
      </section>

      <StaggerGroup className="mt-10 grid gap-4 lg:grid-cols-[1.45fr_1fr]">
        <StaggerItem className="h-full">
          <Card className="relative h-full overflow-hidden p-6 sm:p-8" interactive>
          <div
            className="absolute -right-20 -top-20 size-56 rounded-full bg-brand-50"
            aria-hidden="true"
          />
          <div className="relative">
            <div className="flex items-center justify-between gap-3">
              <Badge variant="brand" dot>
                Registry · next stage
              </Badge>
              <Compass className="size-5 text-line-strong" aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-display text-2xl font-semibold tracking-[-0.02em] text-ink">
              No projects published yet — by design.
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
              This foundation build does not seed fake listings or demo
              balances. Real community projects will appear after the registry
              and escrow contracts are deployed on QDay Aevum.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <Link
                to="/projects"
                className={buttonStyles({ variant: 'outline', size: 'sm' })}
              >
                Open project registry
                <ArrowUpRight className="size-3.5" aria-hidden="true" />
              </Link>
              <Link
                to="/create-project"
                className={buttonStyles({ variant: 'ghost', size: 'sm' })}
              >
                Create a project
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
            <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 border-t border-line pt-4 text-[0.67rem] text-faint">
              <span className="inline-flex items-center gap-1.5">
                <Check className="size-3 text-brand-600" aria-hidden="true" />
                On-chain only
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="size-3 text-brand-600" aria-hidden="true" />
                Community-defined conditions
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="size-3 text-brand-600" aria-hidden="true" />
                Testnet tokens
              </span>
            </div>
          </div>
        </Card>
        </StaggerItem>

        <StaggerItem className="h-full">
          <div className="relative h-full overflow-hidden rounded-3xl bg-pine-950 p-6 text-white shadow-panel sm:p-7">
            <div className="absolute inset-0 hero-glow opacity-70" aria-hidden="true" />
            <div
              className="absolute inset-0 bg-grid-fine opacity-30"
              aria-hidden="true"
            />
            <div className="relative">
              <p className="type-eyebrow text-white/35">
                Trust principles
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-[-0.03em]">
                Money follows agreement.
              </h2>
              <ul className="mt-5 space-y-4">
                {principles.map((principle) => {
                  const Icon = principle.icon
                  return (
                    <li key={principle.title} className="flex gap-3">
                      <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg border border-white/8 bg-white/5 text-lime-300">
                        <Icon className="size-3.5" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-[0.78rem] font-semibold text-white/90">
                          {principle.title}
                        </p>
                        <p className="mt-0.5 text-[0.7rem] leading-relaxed text-white/40">
                          {principle.description}
                        </p>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </div>
          </div>
        </StaggerItem>
      </StaggerGroup>

      <Reveal className="mt-4 rounded-2xl border border-line bg-surface/70 px-4 py-3.5 sm:px-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <Badge variant="brand" size="sm" dot>
              Stage 1 · Foundation
            </Badge>
            <p className="text-[0.7rem] text-muted">
              Environment, design system, routing, wallet access and live
              testnet reads are in place.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {['Architecture', 'Design system', 'Routing', 'Wallet', 'Live reads'].map(
              (item) => (
                <span
                  key={item}
                  className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-2 py-1 text-[0.6rem] font-medium text-ink-soft"
                >
                  <Check className="size-2.5 text-brand-600" aria-hidden="true" />
                  {item}
                </span>
              ),
            )}
          </div>
        </div>
      </Reveal>
    </PageContainer>
  )
}

export default Dashboard
