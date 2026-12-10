import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { X } from 'lucide-react'
import { cn } from '@/utils/cn'

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
  className,
}) {
  const titleId = useId()
  const descriptionId = useId()
  const closeButtonRef = useRef(null)
  const dialogRef = useRef(null)
  const reduceMotion = useReducedMotion()
  const [portalTarget] = useState(() =>
    typeof document !== 'undefined' ? document.body : null,
  )

  useEffect(() => {
    if (!open) return undefined

    const previousOverflow = document.body.style.overflow
    const previouslyFocused = document.activeElement

    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose()
        return
      }

      // Keep keyboard focus inside the dialog while it is open.
      if (event.key === 'Tab' && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll(
          'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
        )
        if (!focusable.length) return
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
      if (previouslyFocused instanceof HTMLElement) {
        previouslyFocused.focus()
      }
    }
  }, [open, onClose])

  if (!portalTarget) return null

  const sizes = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
  }

  return createPortal(
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-[90] overflow-y-auto">
          <motion.div
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.2 }}
            className="fixed inset-0 bg-pine-950/65 backdrop-blur-[3px]"
            onClick={onClose}
            aria-hidden="true"
          />
          <div className="flex min-h-full items-end justify-center p-0 sm:items-center sm:p-6">
            <motion.div
              ref={dialogRef}
              initial={
                reduceMotion
                  ? false
                  : {
                      opacity: 0,
                      y: 24,
                      scale: 0.985,
                    }
              }
              animate={{
                opacity: 1,
                y: 0,
                scale: 1,
              }}
              exit={
                reduceMotion
                  ? undefined
                  : {
                      opacity: 0,
                      y: 16,
                      scale: 0.985,
                    }
              }
              transition={{
                duration: reduceMotion ? 0 : 0.24,
                ease: [0.22, 1, 0.36, 1],
              }}
              role="dialog"
              aria-modal="true"
              aria-labelledby={title ? titleId : undefined}
              aria-describedby={description ? descriptionId : undefined}
              className={cn(
                'relative z-10 w-full rounded-t-3xl border border-line bg-surface shadow-lift sm:rounded-3xl',
                sizes[size] || sizes.md,
                className,
              )}
            >
              <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-5 sm:px-6">
                <div className="min-w-0">
                  {title ? (
                    <h2
                      id={titleId}
                      className="font-display text-xl font-bold tracking-[-0.03em] text-ink"
                    >
                      {title}
                    </h2>
                  ) : null}
                  {description ? (
                    <p
                      id={descriptionId}
                      className="mt-1.5 text-sm leading-relaxed text-muted"
                    >
                      {description}
                    </p>
                  ) : null}
                </div>
                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={onClose}
                  className="-mr-1 -mt-1 grid size-9 shrink-0 place-items-center rounded-xl text-faint transition hover:bg-surface-muted hover:text-ink"
                  aria-label="Close dialog"
                >
                  <X className="size-4.5" aria-hidden="true" />
                </button>
              </div>
              <div className="px-5 py-5 sm:px-6">{children}</div>
              {footer ? (
                <div className="flex flex-wrap items-center gap-3 border-t border-line bg-surface-raised px-5 py-4 sm:px-6">
                  {footer}
                </div>
              ) : null}
            </motion.div>
          </div>
        </div>
      ) : null}
    </AnimatePresence>,
    portalTarget,
  )
}

export default Modal
