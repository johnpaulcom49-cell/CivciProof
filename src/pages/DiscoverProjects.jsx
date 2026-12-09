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
import { Badge, StatusBadge } from '@/components/common/Badge'
import { Card } from '@/components/common/Card'
import { EmptyState } from '@/components/common/EmptyState'
import { SectionHeader } from '@/components/common/SectionHeader'
import { buttonStyles } from '@/components/common/Button'
import { PageContainer } from '@/components/layout/PageContainer'
import { PageHeader } from '@/components/layout/PageHeader'
import { Reveal, StaggerGroup, StaggerItem } from '@/components/motion/MotionPrimitives'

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

      <Reveal className="grid gap-4 lg:grid-cols-[1.5fr_0.9fr]">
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

        <Card className="p-5 sm:p-6" interactive>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="type-eyebrow text-faint">
                Listing standard
              </p>
              <h2 className="mt-1.5 font-display text-xl font-bold tracking-[-0.03em] text-ink">
                What every project shows
              </h2>
            </div>
            <span className="grid size-9 place-items-center rounded-xl bg-mint text-brand-700">
              <ShieldCheck className="size-4" aria-hidden="true" />
            </span>
          </div>
          <ul className="mt-4 space-y-3">
            {listingFields.map((field) => (
              <li key={field} className="flex gap-2.5">
                <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border border-brand-200 bg-mint">
                  <Check className="size-2.5 text-brand-700" aria-hidden="true" />
                </span>
                <span className="text-xs leading-relaxed text-ink-soft">
                  {field}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-5 rounded-xl border border-line bg-surface-raised p-3.5">
            <p className="type-eyebrow mb-2 text-faint">Project states</p>
            <div className="flex flex-wrap gap-1.5">
              <StatusBadge status="funding" size="sm" />
              <StatusBadge status="verification" size="sm" />
              <StatusBadge status="dispute" size="sm" />
              <StatusBadge status="completed" size="sm" />
            </div>
          </div>
          <div className="mt-3 rounded-xl border border-line bg-surface-raised p-3.5">
            <p className="text-[0.67rem] leading-relaxed text-muted">
              <span className="font-semibold text-ink-soft">
                No demo data is mixed in.
              </span>{' '}
              A listing only exists after it has been published by a real
              wallet transaction.
            </p>
          </div>
        </Card>
      </Reveal>

      <Reveal className="mt-10" as="section">
        <SectionHeader
          eyebrow="Focus areas"
          title="Built around essential community repairs"
          action={
            <Sparkles
              className="hidden size-5 text-line-strong sm:block"
              aria-hidden="true"
            />
          }
        />
        <StaggerGroup className="mt-5 grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          {categories.map((category) => {
            const Icon = category.icon
            return (
              <StaggerItem key={category.title} className="h-full">
                <div className="h-full rounded-2xl border border-line bg-surface p-5 shadow-soft transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lift">
                  <span className="grid size-9 place-items-center rounded-xl bg-mint text-brand-700">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <h3 className="mt-3.5 text-sm font-semibold text-ink">
                    {category.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted">
                    {category.description}
                  </p>
                </div>
              </StaggerItem>
            )
          })}
        </StaggerGroup>
      </Reveal>
    </PageContainer>
  )
}

export default DiscoverProjects
