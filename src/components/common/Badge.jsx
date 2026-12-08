import { cn } from '@/utils/cn'

const variants = {
  neutral: 'border-line bg-surface-muted text-ink-soft',
  brand: 'border-brand-200 bg-brand-50 text-brand-800',
  success: 'border-brand-200 bg-brand-50 text-brand-800',
  gold: 'border-gold-200 bg-gold-100 text-gold-600',
  warning: 'border-warning-100 bg-warning-50 text-warning-600',
  danger: 'border-danger-100 bg-danger-50 text-danger-600',
  info: 'border-info-100 bg-info-50 text-info-500',
  outline: 'border-line-strong bg-transparent text-muted',
  dark: 'border-white/12 bg-white/8 text-white/80',
  darkBrand: 'border-brand-400/25 bg-brand-400/10 text-brand-200',
}

const sizes = {
  sm: 'h-6 gap-1.5 px-2 text-[0.65rem]',
  md: 'h-7 gap-1.5 px-2.5 text-[0.7rem]',
  lg: 'h-8 gap-2 px-3 text-xs',
}

export function Badge({
  children,
  variant = 'neutral',
  size = 'md',
  dot = false,
  dotClassName,
  icon: Icon,
  className,
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center whitespace-nowrap rounded-full border font-semibold uppercase tracking-[0.12em]',
        variants[variant] || variants.neutral,
        sizes[size] || sizes.md,
        className,
      )}
    >
      {dot ? (
        <span
          className={cn(
            'size-1.5 rounded-full bg-current',
            dotClassName,
          )}
          aria-hidden="true"
        />
      ) : null}
      {Icon ? <Icon className="size-3" aria-hidden="true" /> : null}
      {children}
    </span>
  )
}

export default Badge
