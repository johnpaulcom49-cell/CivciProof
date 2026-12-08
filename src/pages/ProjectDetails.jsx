import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CircleDot,
  HandCoins,
  MapPin,
  ShieldCheck,
  Wallet,
} from 'lucide-react'
import { Badge } from '@/components/common/Badge'
import { Card } from '@/components/common/Card'
import { EmptyState } from '@/components/common/EmptyState'
import { buttonStyles } from '@/components/common/Button'
import { PageContainer } from '@/components/layout/PageContainer'
import { PageHeader } from '@/components/layout/PageHeader'

const recordSections = [
  {
    title: 'Funding position',
    description:
      'Target, contributed amount and the remaining gap, read from the escrow contract.',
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

export function ProjectDetails() {
  const { projectId } = useParams()

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Project record"
        title="Project details"
        description="A single source of truth for funding, verification and payment state on QDay Aevum."
        meta={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="neutral" size="sm">
              ID · {projectId || 'unassigned'}
            </Badge>
            <Badge variant="gold" size="sm" dot>
              Registry not deployed
            </Badge>
          </div>
        }
        actions={
          <Link
            to="/projects"
            className={buttonStyles({ variant: 'outline', size: 'sm' })}
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            All projects
          </Link>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1.5fr_0.9fr]">
        <EmptyState
          icon={MapPin}
          eyebrow="No indexed record"
          title="This project is not in the registry"
          description={`No on-chain project matches “${projectId || 'unknown'}”. The project registry contract is not deployed in this foundation build, and CivicProof does not substitute sample project data.`}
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

        <Card className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-faint">
                Project record
              </p>
              <h2 className="mt-1.5 font-display text-xl font-semibold tracking-[-0.02em] text-ink">
                What this page will resolve
              </h2>
            </div>
            <span className="grid size-9 place-items-center rounded-xl bg-brand-50 text-brand-700">
              <BadgeCheck className="size-4" aria-hidden="true" />
            </span>
          </div>
          <ul className="mt-4 divide-y divide-line">
            {recordSections.map((section) => {
              const Icon = section.icon
              return (
                <li key={section.title} className="flex gap-3 py-3 first:pt-1">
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
          <p className="mt-3 rounded-xl border border-line bg-surface-raised p-3 text-[0.67rem] leading-relaxed text-muted">
            The page is intentionally empty rather than populated with a
            fictional project. Real records will be resolved directly from the
            deployed contract.
          </p>
        </Card>
      </div>
    </PageContainer>
  )
}

export default ProjectDetails
