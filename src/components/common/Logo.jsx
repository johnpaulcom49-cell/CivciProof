import { useId } from 'react'
import { cn } from '@/utils/cn'

export function LogoMark({ className, size = 40 }) {
  const gradientId = useId()

  return (
    <span
      className={cn(
        'relative inline-grid shrink-0 place-items-center overflow-hidden rounded-[30%] bg-gradient-to-br from-brand-400 via-brand-600 to-brand-800 shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_8px_20px_-10px_rgba(6,19,15,0.9)]',
        className,
      )}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <span className="absolute inset-0 bg-gradient-to-tr from-transparent via-transparent to-white/20" />
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="relative"
        style={{ width: size * 0.62, height: size * 0.62 }}
      >
        <defs>
          <linearGradient id={gradientId} x1="4" y1="3" x2="20" y2="21">
            <stop stopColor="#ffffff" stopOpacity="0.98" />
            <stop offset="1" stopColor="#e8fff5" stopOpacity="0.88" />
          </linearGradient>
        </defs>
        <path
          d="M12 2.9 19.1 5.5v5.9c0 4.5-2.9 7.9-7.1 9.3-4.2-1.4-7.1-4.8-7.1-9.3V5.5L12 2.9Z"
          stroke={`url(#${gradientId})`}
          strokeWidth="1.45"
          strokeLinejoin="round"
        />
        <path
          d="m8.6 12 2.3 2.3 4.6-4.8"
          stroke={`url(#${gradientId})`}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="absolute right-[16%] top-[13%] size-1 rounded-full bg-lime-300 shadow-[0_0_6px_rgba(239,209,136,0.9)]" />
    </span>
  )
}

export function Logo({
  theme = 'dark',
  size = 40,
  showText = true,
  subtitle = false,
  className,
}) {
  return (
    <span className={cn('inline-flex items-center gap-3', className)}>
      <LogoMark size={size} />
      {showText ? (
        <span className="min-w-0">
          <span
            className={cn(
              'block font-display text-[1.35rem] font-semibold leading-none tracking-[-0.025em]',
              theme === 'light' ? 'text-white' : 'text-ink',
            )}
          >
            Civic<span className="text-brand-300">Proof</span>
          </span>
          {subtitle ? (
            <span
              className={cn(
                'mt-1.5 block text-[0.56rem] font-semibold uppercase tracking-[0.22em]',
                theme === 'light' ? 'text-white/45' : 'text-faint',
              )}
            >
              Community verified
            </span>
          ) : null}
        </span>
      ) : null}
    </span>
  )
}

export default Logo
