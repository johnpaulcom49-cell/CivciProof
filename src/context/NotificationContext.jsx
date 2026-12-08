import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
  XCircle,
} from 'lucide-react'
import { cn } from '@/utils/cn'

const NotificationContext = createContext(null)

const variantStyles = {
  success: {
    icon: CheckCircle2,
    iconClass: 'text-brand-600',
    barClass: 'bg-brand-500',
  },
  error: {
    icon: XCircle,
    iconClass: 'text-danger-500',
    barClass: 'bg-danger-500',
  },
  warning: {
    icon: AlertTriangle,
    iconClass: 'text-warning-500',
    barClass: 'bg-warning-500',
  },
  info: {
    icon: Info,
    iconClass: 'text-info-500',
    barClass: 'bg-info-500',
  },
}

function Toast({ toast, onDismiss }) {
  const variant = variantStyles[toast.variant] || variantStyles.info
  const Icon = variant.icon

  useEffect(() => {
    const duration = toast.duration ?? 5000
    if (duration === 0) return undefined
    const timer = window.setTimeout(() => onDismiss(toast.id), duration)
    return () => window.clearTimeout(timer)
  }, [toast.id, toast.duration, onDismiss])

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -12, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: 24, scale: 0.98 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className="pointer-events-auto relative w-full overflow-hidden rounded-2xl border border-line bg-surface shadow-lift"
      role="status"
      aria-live="polite"
    >
      <div className={cn('absolute inset-y-0 left-0 w-1', variant.barClass)} />
      <div className="flex gap-3 p-4 pl-5">
        <Icon
          className={cn('mt-0.5 size-5 shrink-0', variant.iconClass)}
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1">
          {toast.title ? (
            <p className="text-sm font-semibold text-ink">{toast.title}</p>
          ) : null}
          {toast.description ? (
            <p className="mt-0.5 text-sm leading-relaxed text-muted">
              {toast.description}
            </p>
          ) : null}
          {toast.action || null}
        </div>
        <button
          type="button"
          onClick={() => onDismiss(toast.id)}
          className="-m-1 grid size-8 shrink-0 place-items-center rounded-lg text-faint transition hover:bg-surface-muted hover:text-ink"
          aria-label="Dismiss notification"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
    </motion.div>
  )
}

export function NotificationProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const counter = useRef(0)
  const [portalTarget] = useState(() =>
    typeof document !== 'undefined' ? document.body : null,
  )

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const notify = useCallback((input) => {
    const payload = typeof input === 'string' ? { title: input } : input
    counter.current += 1
    const id = `toast-${Date.now()}-${counter.current}`
    const toast = {
      id,
      variant: 'info',
      ...payload,
    }

    setToasts((current) => {
      const next = [...current, toast]
      return next.slice(-4)
    })

    return id
  }, [])

  const value = useMemo(
    () => ({ notify, dismiss, toasts }),
    [notify, dismiss, toasts],
  )

  return (
    <NotificationContext.Provider value={value}>
      {children}
      {portalTarget
        ? createPortal(
            <div
              className="pointer-events-none fixed inset-x-0 top-0 z-[100] flex flex-col items-end gap-2 p-3 sm:p-5"
              aria-label="Notifications"
            >
              <div className="flex w-full max-w-sm flex-col gap-2">
                <AnimatePresence initial={false}>
                  {toasts.map((toast) => (
                    <Toast
                      key={toast.id}
                      toast={toast}
                      onDismiss={dismiss}
                    />
                  ))}
                </AnimatePresence>
              </div>
            </div>,
            portalTarget,
          )
        : null}
    </NotificationContext.Provider>
  )
}

export function useNotifications() {
  const context = useContext(NotificationContext)
  if (!context) {
    throw new Error(
      'useNotifications must be used within a NotificationProvider',
    )
  }
  return context
}
