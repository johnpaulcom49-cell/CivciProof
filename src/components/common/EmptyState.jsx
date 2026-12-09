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
        'relative overflow-hidden rounded-3xl border border-dashed border-line-strong bg-surface/80 px-6 py-12 text-center shadow-soft sm:px-10 sm:py-16',
        className,
      )}
    >
      <div
        className="pointer-events-none absolute inset-0 bg-grid-light opacity-40"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 mint-glow opacity-70"
        aria-hidden="true"
      />
      <div className="relative mx-auto flex max-w-xl flex-col items-center">
        {Icon ? (
          <div className="relative mb-5">
            <span
              className="absolute inset-0 scale-125 rounded-[1.35rem] border border-brand-100/70"
              aria-hidden="true"
            />
            <div className="relative grid size-14 place-items-center rounded-2xl border border-brand-100 bg-mint text-brand-700 shadow-[inset_0_1px_0_white]">
              <Icon className="size-6" aria-hidden="true" />
            </div>
            <span
              className="absolute -right-1 -top-1 size-2.5 rounded-full border-2 border-surface bg-lime-400"
              aria-hidden="true"
            />
          </div>
        ) : null}
        {eyebrow ? (
          <p className="type-eyebrow mb-2 text-faint">{eyebrow}</p>
        ) : null}
        <h2 className="type-section-title text-balance text-ink">{title}</h2>
        {description ? (
          <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-muted">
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
