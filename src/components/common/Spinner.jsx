import { LoaderCircle } from 'lucide-react'
import { cn } from '@/utils/cn'

const sizes = {
  sm: 'size-4',
  md: 'size-5',
  lg: 'size-7',
}

export function Spinner({ size = 'md', className, label }) {
  return (
    <span
      className={cn('inline-flex items-center gap-2 text-muted', className)}
      role={label ? 'status' : undefined}
    >
      <LoaderCircle
        className={cn('animate-spin text-brand-600', sizes[size] || sizes.md)}
        aria-hidden="true"
      />
      {label ? <span className="text-sm">{label}</span> : null}
    </span>
  )
}

export function LoadingState({ title = 'Loading', description, className }) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-3xl border border-line bg-surface px-6 py-16 text-center',
        className,
      )}
      role="status"
    >
      <div className="relative mb-5">
        <span className="absolute inset-0 animate-ping rounded-full bg-brand-100" />
        <span className="relative grid size-12 place-items-center rounded-full border border-brand-100 bg-brand-50">
          <LoaderCircle
            className="size-5 animate-spin text-brand-600"
            aria-hidden="true"
          />
        </span>
      </div>
      <p className="text-sm font-semibold text-ink">{title}</p>
      {description ? (
        <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>
      ) : null}
    </div>
  )
}

export function Skeleton({ className }) {
  return (
    <span
      className={cn(
        'block animate-pulse rounded-lg bg-canvas-deep',
        className,
      )}
      aria-hidden="true"
    />
  )
}

export default Spinner
