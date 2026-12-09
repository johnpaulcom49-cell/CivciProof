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
            <span
              className="h-px w-6 bg-gradient-to-r from-brand-500 to-lime-400"
              aria-hidden="true"
            />
            <p className="type-eyebrow text-brand-700">{eyebrow}</p>
          </div>
        ) : null}
        <h1 className="type-page-title text-balance text-ink">{title}</h1>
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
