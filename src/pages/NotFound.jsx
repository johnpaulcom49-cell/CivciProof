import { Link } from 'react-router-dom'
import { ArrowLeft, Compass, LayoutDashboard } from 'lucide-react'
import { Card } from '@/components/common/Card'
import { buttonStyles } from '@/components/common/Button'
import { PageContainer } from '@/components/layout/PageContainer'

export function NotFound() {
  return (
    <PageContainer>
      <div className="grid min-h-[60vh] place-items-center py-10">
        <Card className="relative w-full max-w-xl overflow-hidden p-8 text-center sm:p-12">
          <div
            className="pointer-events-none absolute inset-0 bg-grid-light opacity-50"
            aria-hidden="true"
          />
          <div className="relative">
            <span className="mx-auto grid size-14 place-items-center rounded-2xl border border-brand-100 bg-brand-50 text-brand-700">
              <Compass className="size-6" aria-hidden="true" />
            </span>
            <p className="mt-6 font-display text-6xl font-semibold leading-none tracking-[-0.04em] text-line-strong">
              404
            </p>
            <h1 className="mt-3 font-display text-2xl font-semibold tracking-[-0.02em] text-ink">
              This page isn&apos;t on the map
            </h1>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted">
              The route you requested does not exist in this CivicProof build.
              Your wallet was not affected.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2.5">
              <Link
                to="/"
                className={buttonStyles({ variant: 'primary', size: 'md' })}
              >
                <LayoutDashboard className="size-3.5" aria-hidden="true" />
                Go to dashboard
              </Link>
              <Link
                to="/projects"
                className={buttonStyles({ variant: 'outline', size: 'md' })}
              >
                <ArrowLeft className="size-3.5" aria-hidden="true" />
                Discover projects
              </Link>
            </div>
          </div>
        </Card>
      </div>
    </PageContainer>
  )
}

export default NotFound
