import { cn } from '@/utils/cn'

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'default',
  className,
  valueClassName,
}) {
  const toneStyles = {
    default: 'bg-surface text-ink',
    brand: 'border-brand-100 bg-mint text-pine-900',
    dark: 'border-pine-700 bg-pine-950 text-white',
  }

  return (
    <div
      className={cn(
        'group relative overflow-hidden rounded-2xl border border-line bg-surface p-5 shadow-soft transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lift',
        toneStyles[tone] || toneStyles.default,
        className,
      )}
    >
      <span
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-lime-300/70 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        aria-hidden="true"
      />
      <div className="flex items-start justify-between gap-3">
        <p
          className={cn(
            'type-eyebrow',
            tone === 'dark' ? 'text-white/45' : 'text-faint',
          )}
        >
          {label}
        </p>
        {Icon ? (
          <span
            className={cn(
              'grid size-8 shrink-0 place-items-center rounded-xl transition-colors',
              tone === 'dark'
                ? 'bg-white/8 text-white/70'
                : 'bg-mint text-brand-700 group-hover:bg-brand-100',
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
          </span>
        ) : null}
      </div>
      <p
        className={cn(
          'mt-4 font-display text-[1.7rem] font-bold leading-none tracking-[-0.03em]',
          tone === 'dark' ? 'text-white' : 'text-ink',
          valueClassName,
        )}
      >
        {value}
      </p>
      {hint ? (
        <p
          className={cn(
            'mt-2 text-xs leading-relaxed',
            tone === 'dark' ? 'text-white/45' : 'text-muted',
          )}
        >
          {hint}
        </p>
      ) : null}
    </div>
  )
}

export default StatCard
