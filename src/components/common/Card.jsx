import { cn } from '@/utils/cn'

export function Card({
  children,
  className,
  as: Component = 'div',
  interactive = false,
  ...props
}) {
  return (
    <Component
      className={cn(
        'rounded-3xl border border-line bg-surface shadow-soft',
        interactive &&
          'transition-[transform,border-color,box-shadow] duration-300 ease-out hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lift',
        className,
      )}
      {...props}
    >
      {children}
    </Component>
  )
}

export function CardHeader({ children, className, ...props }) {
  return (
    <div className={cn('px-5 pt-5 sm:px-6 sm:pt-6', className)} {...props}>
      {children}
    </div>
  )
}

export function CardTitle({ children, className, as: Component = 'h3', ...props }) {
  return (
    <Component
      className={cn('type-card-title text-ink', className)}
      {...props}
    >
      {children}
    </Component>
  )
}

export function CardDescription({ children, className, ...props }) {
  return (
    <p
      className={cn('mt-1.5 text-sm leading-relaxed text-muted', className)}
      {...props}
    >
      {children}
    </p>
  )
}

export function CardContent({ children, className, ...props }) {
  return (
    <div className={cn('p-5 sm:p-6', className)} {...props}>
      {children}
    </div>
  )
}

export function CardFooter({ children, className, ...props }) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-3 border-t border-line bg-surface-raised px-5 py-4 sm:px-6',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  )
}

export function CardEyebrow({ children, className, ...props }) {
  return (
    <p className={cn('type-eyebrow text-faint', className)} {...props}>
      {children}
    </p>
  )
}

export default Card
