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
    brand: 'bg-brand-50 text-brand-900 border-brand-100',
    dark: 'bg-pine-950 text-white border-pine-800',
  }

  return (
    <div
      className={cn(
        'group relative overflow-hidden rounded-2xl border border-line bg-surface p-5 shadow-soft transition duration-300 hover:-translate-y-0.5 hover:shadow-lift',
        toneStyles[tone] || toneStyles.default,
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p
          className={cn(
            'text-[0.64rem] font-semibold uppercase tracking-[0.17em]',
            tone === 'dark' ? 'text-white/45' : 'text-faint',
          )}
        >
          {label}
        </p>
        {Icon ? (
          <span
            className={cn(
              'grid size-8 shrink-0 place-items-center rounded-xl',
              tone === 'dark'
                ? 'bg-white/8 text-white/70'
                : 'bg-surface-muted text-ink-soft',
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
          </span>
        ) : null}
      </div>
      <p
        className={cn(
          'mt-4 font-display text-[1.75rem] font-semibold leading-none tracking-[-0.02em]',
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
