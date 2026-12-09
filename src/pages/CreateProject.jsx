import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BadgeCheck,
  CircleDollarSign,
  ClipboardCheck,
  FileSignature,
  ShieldCheck,
  Users,
  Wallet,
} from 'lucide-react'
import appConfig from '@/config/env'
import { Badge } from '@/components/common/Badge'
import { Card } from '@/components/common/Card'
import { buttonStyles } from '@/components/common/Button'
import { PageContainer } from '@/components/layout/PageContainer'
import { PageHeader } from '@/components/layout/PageHeader'
import { Reveal, StaggerGroup, StaggerItem } from '@/components/motion/MotionPrimitives'
import { useWallet } from '@/context/WalletContext'
import { shortenAddress } from '@/utils/format'

const stages = [
  {
    title: 'Describe the repair',
    description:
      'Set the location, category, cost target and the outcome the community expects.',
    icon: FileSignature,
  },
  {
    title: 'Name the contractor',
    description:
      'Provide the wallet address that will receive the release, not a platform-held balance.',
    icon: CircleDollarSign,
  },
  {
    title: 'Define verification',
    description:
      'Agree the conditions, evidence and reviewer group before collecting a single token.',
    icon: ClipboardCheck,
  },
  {
    title: 'Publish on-chain',
    description:
      'Deploy the project through the escrow contract so funding rules are public from day one.',
    icon: BadgeCheck,
  },
]

const requirements = [
  'A specific infrastructure problem — not a general fundraising pitch',
  'A funding target in tUSD8 with a clear use of funds',
  'The contractor wallet address and scope of work',
  'Release conditions that a reviewer can actually check',
  'A named group of community verification members',
]

export function CreateProject() {
  const wallet = useWallet()

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Project workspace"
        title="Create a project"
        description="Publish a community infrastructure project with transparent funding rules and a verification plan that residents can inspect before contributing."
        meta={
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-[0.68rem] text-muted">
            <Wallet className="size-3.5 text-brand-600" aria-hidden="true" />
            <span className="font-mono text-ink-soft">
              {shortenAddress(wallet.address, 6, 4)}
            </span>
            <span className="text-line-strong">·</span>
            {appConfig.chain.name}
            <Badge variant="success" size="sm" dot>
              Connected
            </Badge>
          </span>
        }
        actions={
          <Badge variant="gold" dot>
            Publishing · Stage 3
          </Badge>
        }
      />

      <Reveal className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="overflow-hidden rounded-3xl border border-line bg-surface shadow-soft">
          <div className="relative overflow-hidden bg-pine-950 p-6 text-white sm:p-8">
            <div className="absolute inset-0 hero-glow opacity-70" aria-hidden="true" />
            <div
              className="absolute inset-0 bg-grid-fine opacity-40"
              aria-hidden="true"
            />
            <div className="relative">
              <Badge variant="darkBrand" dot>
                Escrow deployment pending
              </Badge>
              <h2 className="mt-4 max-w-lg font-display text-2xl font-semibold tracking-[-0.02em] sm:text-3xl">
                Project publishing opens with the escrow contract.
              </h2>
              <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-white/50">
                The foundation build establishes the wallet, network and design
                system. The project form will activate once the escrow and
                registry contracts are deployed — never against a simulated
                contract.
              </p>
            </div>
          </div>

          <div className="grid gap-px bg-line sm:grid-cols-2">
            {stages.map((stage, index) => {
              const Icon = stage.icon
              return (
                <div key={stage.title} className="bg-surface p-5 sm:p-6">
                  <div className="flex items-center justify-between">
                    <span className="grid size-9 place-items-center rounded-xl border border-brand-100 bg-brand-50 text-brand-700">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-[0.62rem] font-semibold text-faint">
                      0{index + 1}
                    </span>
                  </div>
                  <h3 className="mt-3.5 text-sm font-semibold text-ink">
                    {stage.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted">
                    {stage.description}
                  </p>
                </div>
              )
            })}
          </div>
        </div>

        <Card className="flex flex-col p-5 sm:p-6" interactive>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="type-eyebrow text-faint">Project brief</p>
              <h2 className="mt-1.5 font-display text-xl font-bold tracking-[-0.03em] text-ink">
                What you&apos;ll need
              </h2>
            </div>
            <span className="grid size-9 place-items-center rounded-xl bg-mint text-brand-700">
              <ClipboardCheck className="size-4" aria-hidden="true" />
            </span>
          </div>

          <ul className="mt-4 space-y-3">
            {requirements.map((requirement) => (
              <li key={requirement} className="flex gap-2.5">
                <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border border-brand-200 bg-mint">
                  <ShieldCheck
                    className="size-2.5 text-brand-700"
                    aria-hidden="true"
                  />
                </span>
                <span className="text-xs leading-relaxed text-ink-soft">
                  {requirement}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-5 flex gap-2.5 rounded-xl border border-lime-300/70 bg-lime-100/55 p-3.5">
            <Users
              className="mt-0.5 size-3.5 shrink-0 text-lime-600"
              aria-hidden="true"
            />
            <p className="text-[0.67rem] leading-relaxed text-lime-600">
              Verification is a community responsibility. A project should name
              real reviewers and conditions — not rely on a single upload as
              automatic proof.
            </p>
          </div>

          <div className="mt-auto flex flex-wrap gap-2 pt-5">
            <Link
              to="/verification"
              className={buttonStyles({ variant: 'outline', size: 'sm' })}
            >
              Verification guide
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
            <Link
              to="/projects"
              className={buttonStyles({ variant: 'ghost', size: 'sm' })}
            >
              Browse registry
            </Link>
          </div>
        </Card>
      </Reveal>

      <StaggerGroup as="section" className="mt-4 grid gap-3.5 sm:grid-cols-3">
        {[
          {
            title: 'Funds go to a contract',
            text: 'Contributors send tUSD8 to the project escrow, not to the creator.',
            icon: ShieldCheck,
          },
          {
            title: 'Release rules are public',
            text: 'The verification plan and payout address are visible before funding starts.',
            icon: FileSignature,
          },
          {
            title: 'Every action is recorded',
            text: 'Contributions, decisions and releases are written to QDay Aevum.',
            icon: BadgeCheck,
          },
        ].map((item) => {
          const Icon = item.icon
          return (
            <StaggerItem key={item.title} className="h-full">
              <div className="flex h-full gap-3 rounded-2xl border border-line bg-surface p-4 shadow-soft transition-[border-color,box-shadow] duration-300 hover:border-brand-200 hover:shadow-lift">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-mint text-brand-700">
                  <Icon className="size-3.5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-ink">{item.title}</p>
                  <p className="mt-1 text-[0.68rem] leading-relaxed text-muted">
                    {item.text}
                  </p>
                </div>
              </div>
            </StaggerItem>
          )
        })}
      </StaggerGroup>
    </PageContainer>
  )
}

export default CreateProject
