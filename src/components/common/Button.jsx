import { motion, useReducedMotion } from 'framer-motion'
import { LoaderCircle } from 'lucide-react'
import { cn } from '@/utils/cn'

const baseStyles =
  'inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-xl font-semibold transition-[background-color,border-color,color,box-shadow,transform] duration-200 disabled:pointer-events-none disabled:opacity-45'

const variants = {
  primary:
    'bg-brand-800 text-white shadow-button hover:bg-pine-900 hover:shadow-[0_14px_28px_-14px_rgba(21,63,53,0.72)] active:bg-pine-950',
  secondary:
    'border border-brand-100 bg-mint text-brand-900 hover:border-brand-200 hover:bg-brand-100 active:bg-brand-200/70',
  outline:
    'border border-line-strong bg-surface text-ink hover:border-brand-300 hover:bg-mint/70 hover:text-brand-900',
  subtle:
    'border border-brand-100/70 bg-brand-50 text-brand-800 hover:border-brand-200 hover:bg-brand-100',
  ghost: 'text-ink-soft hover:bg-surface-muted hover:text-ink',
  dark: 'border border-white/15 bg-white/8 text-white backdrop-blur hover:bg-white/14',
  lime: 'bg-lime-400 text-pine-950 shadow-[0_10px_24px_-14px_rgba(169,217,75,0.85)] hover:bg-lime-300 active:bg-lime-500',
  destructive:
    'bg-danger-500 text-white shadow-[0_10px_24px_-14px_rgba(217,83,79,0.8)] hover:bg-danger-600',
  danger:
    'bg-danger-500 text-white shadow-[0_10px_24px_-14px_rgba(217,83,79,0.8)] hover:bg-danger-600',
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
  const reduceMotion = useReducedMotion()
  const isDisabled = disabled || loading

  return (
    <motion.button
      type={type}
      className={buttonStyles({ variant, size, fullWidth, className })}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      whileHover={
        reduceMotion || isDisabled
          ? undefined
          : {
              y: -1,
            }
      }
      whileTap={
        reduceMotion || isDisabled
          ? undefined
          : {
              scale: 0.985,
            }
      }
      transition={{
        duration: reduceMotion ? 0 : 0.18,
        ease: [0.22, 1, 0.36, 1],
      }}
      {...props}
    >
      {loading ? (
        <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
      ) : null}
      {children}
    </motion.button>
  )
}

export default Button
