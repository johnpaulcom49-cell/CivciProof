import { cn } from '@/utils/cn'

export function SectionHeader({
  eyebrow,
  title,
  description,
  action,
  className,
  titleClassName,
  descriptionClassName,
}) {
  return (
    <div
      className={cn(
        'flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between',
        className,
      )}
    >
      <div className="max-w-2xl">
        {eyebrow ? (
          <div className="mb-2 flex items-center gap-2.5">
            <span
              className="h-px w-5 bg-gradient-to-r from-brand-500 to-lime-400"
              aria-hidden="true"
            />
            <p className="type-eyebrow text-brand-700">{eyebrow}</p>
          </div>
        ) : null}
        <h2 className={cn('type-section-title text-balance text-ink', titleClassName)}>
          {title}
        </h2>
        {description ? (
          <p
            className={cn(
              'mt-2.5 max-w-xl text-sm leading-relaxed text-muted',
              descriptionClassName,
            )}
          >
            {description}
          </p>
        ) : null}
      </div>
      {action ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          {action}
        </div>
      ) : null}
    </div>
  )
}

export default SectionHeader
