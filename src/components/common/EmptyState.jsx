import { cn } from '@/utils/cn'

export function EmptyState({
  icon: Icon,
  eyebrow,
  title,
  description,
  action,
  children,
  className,
}) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-3xl border border-dashed border-line-strong bg-surface/70 px-6 py-12 text-center sm:px-10 sm:py-16',
        className,
      )}
    >
      <div
        className="pointer-events-none absolute inset-0 bg-grid-light opacity-40"
        aria-hidden="true"
      />
      <div className="relative mx-auto flex max-w-xl flex-col items-center">
        {Icon ? (
          <div className="mb-5 grid size-14 place-items-center rounded-2xl border border-brand-100 bg-brand-50 text-brand-700 shadow-[inset_0_1px_0_white]">
            <Icon className="size-6" aria-hidden="true" />
          </div>
        ) : null}
        {eyebrow ? (
          <p className="mb-2 text-[0.63rem] font-semibold uppercase tracking-[0.2em] text-faint">
            {eyebrow}
          </p>
        ) : null}
        <h2 className="font-display text-2xl font-semibold tracking-[-0.02em] text-ink">
          {title}
        </h2>
        {description ? (
          <p className="mt-2.5 text-sm leading-relaxed text-muted">
            {description}
          </p>
        ) : null}
        {action ? (
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {action}
          </div>
        ) : null}
        {children}
      </div>
    </div>
  )
}

export default EmptyState
