import { LoaderCircle } from 'lucide-react'
import { cn } from '@/utils/cn'

const baseStyles =
  'inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-xl font-semibold transition-[background-color,border-color,color,box-shadow,transform] duration-200 disabled:pointer-events-none disabled:opacity-50'

const variants = {
  primary:
    'bg-brand-600 text-white shadow-[0_10px_24px_-14px_rgba(12,122,91,0.9)] hover:bg-brand-700 hover:shadow-[0_14px_28px_-14px_rgba(12,122,91,0.8)] active:translate-y-px',
  secondary:
    'bg-pine-900 text-white shadow-[0_10px_24px_-16px_rgba(6,19,15,0.9)] hover:bg-pine-800 active:translate-y-px',
  outline:
    'border border-line-strong bg-surface text-ink hover:border-brand-300 hover:bg-brand-50/60',
  subtle:
    'bg-brand-50 text-brand-800 hover:bg-brand-100 border border-brand-100/80',
  ghost: 'text-ink-soft hover:bg-surface-muted hover:text-ink',
  dark: 'border border-white/15 bg-white/8 text-white backdrop-blur hover:bg-white/14',
  danger:
    'bg-danger-500 text-white shadow-[0_10px_24px_-14px_rgba(196,71,47,0.9)] hover:bg-danger-600',
  link: 'rounded-md px-0 text-brand-700 underline-offset-4 hover:text-brand-600 hover:underline',
}

const sizes = {
  xs: 'h-8 px-2.5 text-xs',
  sm: 'h-9 px-3.5 text-[0.8rem]',
  md: 'h-11 px-4 text-sm',
  lg: 'h-12 px-5 text-[0.9375rem]',
  icon: 'size-10 p-0',
}

export function buttonStyles({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className,
} = {}) {
  return cn(
    baseStyles,
    variants[variant] || variants.primary,
    sizes[size] || sizes.md,
    fullWidth && 'w-full',
    className,
  )
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  loading = false,
  className,
  disabled,
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      className={buttonStyles({ variant, size, fullWidth, className })}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
      ) : null}
      {children}
    </button>
  )
}

export default Button
