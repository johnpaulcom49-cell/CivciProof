import { cn } from '@/utils/cn'

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  meta,
  className,
}) {
  return (
    <header
      className={cn(
        'mb-7 flex flex-col gap-5 border-b border-line pb-7 sm:mb-8 sm:flex-row sm:items-end sm:justify-between',
        className,
      )}
    >
      <div className="min-w-0 max-w-3xl">
        {eyebrow ? (
          <div className="mb-3 flex items-center gap-2.5">
            <span className="h-px w-6 bg-brand-500" aria-hidden="true" />
            <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-700">
              {eyebrow}
            </p>
          </div>
        ) : null}
        <h1 className="font-display text-[2.1rem] font-semibold leading-[1.03] tracking-[-0.025em] text-ink sm:text-[2.7rem]">
          {title}
        </h1>
        {description ? (
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted sm:text-[0.95rem]">
            {description}
          </p>
        ) : null}
        {meta ? <div className="mt-4">{meta}</div> : null}
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          {actions}
        </div>
      ) : null}
    </header>
  )
}

export default PageHeader
