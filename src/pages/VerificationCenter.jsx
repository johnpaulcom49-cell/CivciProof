import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  ClipboardCheck,
  Eye,
  FileSearch,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { Badge, StatusBadge } from '@/components/common/Badge'
import { Card } from '@/components/common/Card'
import { EmptyState } from '@/components/common/EmptyState'
import { buttonStyles } from '@/components/common/Button'
import { PageContainer } from '@/components/layout/PageContainer'
import { PageHeader } from '@/components/layout/PageHeader'
import { Reveal, StaggerGroup, StaggerItem } from '@/components/motion/MotionPrimitives'
import { useWallet } from '@/context/WalletContext'
import { shortenAddress } from '@/utils/format'

const caseIncludes = [
  'The project brief and agreed release conditions',
  'Contractor submissions and supporting evidence',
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

export function VerificationCenter() {
  const wallet = useWallet()

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Reviewer workspace"
        title="Verification centre"
        description="Review the evidence attached to a project, confirm the agreed conditions and record a decision that the escrow contract can act on."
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
          <Badge variant="gold" dot>
            Cases · Stage 5
          </Badge>
        }
      />

      <Reveal className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <div className="relative overflow-hidden rounded-3xl bg-pine-950 p-6 text-white shadow-panel sm:p-8">
          <div className="absolute inset-0 hero-glow opacity-80" aria-hidden="true" />
          <div
            className="absolute inset-0 bg-grid-fine opacity-35"
            aria-hidden="true"
          />
          <div className="relative">
            <StatusBadge
              status="verification"
              variant="darkBrand"
              dotClassName="bg-lime-300"
            >
              Community verification
            </StatusBadge>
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
                { label: 'Review', value: 'Agreed conditions', icon: FileSearch },
                { label: 'Confirm', value: 'Reviewer quorum', icon: Users },
                { label: 'Release', value: 'Contract action', icon: BadgeCheck },
              ].map((item) => {
                const Icon = item.icon
                return (
                  <div
                    key={item.label}
                    className="rounded-xl border border-white/8 bg-white/[0.045] p-3"
                  >
                    <Icon
                      className="size-3.5 text-brand-300"
                      aria-hidden="true"
                    />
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
                  <BadgeCheck
                    className="size-2.5 text-brand-700"
                    aria-hidden="true"
                  />
                </span>
                <span className="text-xs leading-relaxed text-ink-soft">
                  {item}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-5 flex gap-2.5 rounded-xl border border-lime-300/70 bg-lime-100/55 p-3.5">
            <AlertTriangle
              className="mt-0.5 size-3.5 shrink-0 text-lime-600"
              aria-hidden="true"
            />
            <p className="text-[0.67rem] leading-relaxed text-lime-600">
              Uploaded photographs can be staged, incomplete or misleading.
              They support a human review; they do not independently prove
              physical work quality.
            </p>
          </div>
        </Card>
      </Reveal>

      <Reveal className="mt-4">
        <EmptyState
          icon={ClipboardCheck}
          eyebrow="No assigned cases"
          title="Nothing waiting for this wallet"
          description="Verification cases will appear only after a real project is funded and a reviewer group is assigned on-chain. No demo cases or simulated approvals are shown."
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
                to="/settings"
                className={buttonStyles({ variant: 'outline', size: 'md' })}
              >
                Network settings
              </Link>
            </>
          }
        />
      </Reveal>

      <StaggerGroup as="section" className="mt-4 grid gap-3.5 sm:grid-cols-3">
        {principles.map((principle) => {
          const Icon = principle.icon
          return (
            <StaggerItem key={principle.title} className="h-full">
              <div className="h-full rounded-2xl border border-line bg-surface p-4 shadow-soft transition-[border-color,box-shadow] duration-300 hover:border-brand-200 hover:shadow-lift">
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
            </StaggerItem>
          )
        })}
      </StaggerGroup>
    </PageContainer>
  )
}

export default VerificationCenter
