import { cn } from '@/utils/cn'

const variants = {
  neutral: 'border-line bg-surface-muted text-ink-soft',
  brand: 'border-brand-200 bg-brand-50 text-brand-800',
  mint: 'border-brand-100 bg-mint text-brand-800',
  lime: 'border-lime-300 bg-lime-100 text-lime-600',
  success: 'border-success-100 bg-success-50 text-success-600',
  funding: 'border-brand-200 bg-mint text-brand-800',
  verification: 'border-info-100 bg-info-50 text-info-600',
  dispute: 'border-danger-100 bg-danger-50 text-danger-600',
  completed: 'border-success-100 bg-success-50 text-success-600',
  pending: 'border-warning-100 bg-warning-50 text-warning-600',
  gold: 'border-lime-300 bg-lime-100 text-lime-600',
  warning: 'border-warning-100 bg-warning-50 text-warning-600',
  danger: 'border-danger-100 bg-danger-50 text-danger-600',
  info: 'border-info-100 bg-info-50 text-info-600',
  outline: 'border-line-strong bg-transparent text-muted',
  dark: 'border-white/12 bg-white/8 text-white/80',
  darkBrand: 'border-brand-400/25 bg-brand-400/10 text-brand-200',
}

const sizes = {
  xs: 'h-5 gap-1 px-1.5 text-[0.56rem] tracking-[0.1em]',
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
          className={cn('size-1.5 rounded-full bg-current', dotClassName)}
          aria-hidden="true"
        />
      ) : null}
      {Icon ? <Icon className="size-3" aria-hidden="true" /> : null}
      {children}
    </span>
  )
}

const statusConfig = {
  funding: {
    label: 'Funding',
    variant: 'funding',
    dotClassName: 'bg-brand-500',
  },
  verification: {
    label: 'Verification',
    variant: 'verification',
    dotClassName: 'bg-info-500',
  },
  dispute: {
    label: 'Dispute',
    variant: 'dispute',
    dotClassName: 'bg-danger-500',
  },
  completed: {
    label: 'Completed',
    variant: 'completed',
    dotClassName: 'bg-success-500',
  },
}

/**
 * Project lifecycle badge. Every status shares the same shape and rhythm;
 * only the semantic colour changes.
 */
export function StatusBadge({
  status = 'funding',
  children,
  size = 'md',
  dot = true,
  variant,
  dotClassName,
  className,
}) {
  const config = statusConfig[status] || statusConfig.funding

  return (
    <Badge
      variant={variant || config.variant}
      size={size}
      dot={dot}
      dotClassName={dotClassName || config.dotClassName}
      className={className}
    >
      {children || config.label}
    </Badge>
  )
}

export default Badge
