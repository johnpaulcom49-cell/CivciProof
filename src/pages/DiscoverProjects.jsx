import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Compass,
  Droplets,
  Landmark,
  ShieldCheck,
  Sparkles,
  Wrench,
  Zap,
} from 'lucide-react'
import { Badge } from '@/components/common/Badge'
import { Card } from '@/components/common/Card'
import { EmptyState } from '@/components/common/EmptyState'
import { buttonStyles } from '@/components/common/Button'
import { PageContainer } from '@/components/layout/PageContainer'
import { PageHeader } from '@/components/layout/PageHeader'

const categories = [
  {
    title: 'Water & boreholes',
    description:
      'Borehole repairs, pumps, storage tanks and community water points.',
    icon: Droplets,
  },
  {
    title: 'Energy & electrical',
    description:
      'Transformer repairs, street lighting and essential electrical works.',
    icon: Zap,
  },
  {
    title: 'Public facilities',
    description:
      'Clinics, classrooms, sanitation blocks and shared civic spaces.',
    icon: Landmark,
  },
  {
    title: 'Essential services',
    description:
      'Repairs and services that keep a neighbourhood functioning safely.',
    icon: Wrench,
  },
]

const listingFields = [
  'The exact infrastructure problem and location',
  'A funding target denominated in tUSD8',
  'The contractor address that will receive payment',
  'Agreed verification conditions before release',
  'The community members responsible for review',
]

export function DiscoverProjects() {
  return (
    <PageContainer>
      <PageHeader
        eyebrow="Project registry"
        title="Discover projects"
        description="Community infrastructure proposals published on QDay Aevum. Only real on-chain records will be shown here — CivicProof does not seed sample listings."
        actions={
          <>
            <Badge variant="gold" dot>
              Registry · Stage 2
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

      <div className="grid gap-4 lg:grid-cols-[1.5fr_0.9fr]">
        <EmptyState
          icon={Compass}
          eyebrow="Registry not deployed"
          title="No on-chain projects yet"
          description="The project registry and escrow contracts arrive in the next build stage. When a real project is published to QDay Aevum, it will appear here with its contract address, funding target and verification plan."
          action={
            <>
              <Link
                to="/create-project"
                className={buttonStyles({ variant: 'primary', size: 'md' })}
              >
                Prepare a project
                <ArrowUpRight className="size-3.5" aria-hidden="true" />
              </Link>
              <Link
                to="/settings"
                className={buttonStyles({ variant: 'outline', size: 'md' })}
              >
                View network settings
              </Link>
            </>
          }
        />

        <Card className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-faint">
                Listing standard
              </p>
              <h2 className="mt-1.5 font-display text-xl font-semibold tracking-[-0.02em] text-ink">
                What every project shows
              </h2>
            </div>
            <span className="grid size-9 place-items-center rounded-xl bg-brand-50 text-brand-700">
              <ShieldCheck className="size-4" aria-hidden="true" />
            </span>
          </div>
          <ul className="mt-4 space-y-3">
            {listingFields.map((field) => (
              <li key={field} className="flex gap-2.5">
                <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border border-brand-200 bg-brand-50">
                  <Check className="size-2.5 text-brand-700" aria-hidden="true" />
                </span>
                <span className="text-xs leading-relaxed text-ink-soft">
                  {field}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-5 rounded-xl border border-line bg-surface-raised p-3.5">
            <p className="text-[0.67rem] leading-relaxed text-muted">
              <span className="font-semibold text-ink-soft">
                No demo data is mixed in.
              </span>{' '}
              A listing only exists after it has been published by a real
              wallet transaction.
            </p>
          </div>
        </Card>
      </div>

      <section className="mt-10">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[0.62rem] font-semibold uppercase tracking-[0.2em] text-brand-700">
              Focus areas
            </p>
            <h2 className="mt-1.5 font-display text-2xl font-semibold tracking-[-0.02em] text-ink">
              Built around essential community repairs
            </h2>
          </div>
          <Sparkles
            className="hidden size-5 text-line-strong sm:block"
            aria-hidden="true"
          />
        </div>
        <div className="mt-5 grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          {categories.map((category) => {
            const Icon = category.icon
            return (
              <div
                key={category.title}
                className="rounded-2xl border border-line bg-surface p-5 shadow-soft transition hover:border-brand-200 hover:shadow-lift"
              >
                <span className="grid size-9 place-items-center rounded-xl bg-surface-muted text-ink-soft">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <h3 className="mt-3.5 text-sm font-semibold text-ink">
                  {category.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted">
                  {category.description}
                </p>
              </div>
            )
          })}
        </div>
      </section>
    </PageContainer>
  )
}

export default DiscoverProjects
