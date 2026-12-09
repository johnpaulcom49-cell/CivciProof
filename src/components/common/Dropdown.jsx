import { createContext, useContext, useEffect, useId, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { cn } from '@/utils/cn'

const DropdownContext = createContext(null)

export function Dropdown({
  trigger,
  children,
  align = 'end',
  className,
  panelClassName,
  ariaLabel,
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)
  const panelRef = useRef(null)
  const panelId = useId()
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    if (!open) return undefined

    const handlePointerDown = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setOpen(false)
      }
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  const close = () => setOpen(false)

  return (
    <DropdownContext.Provider value={{ close }}>
      <div ref={rootRef} className={cn('relative', className)}>
        {trigger({
          open,
          toggle: () => setOpen((current) => !current),
          close,
          panelId,
        })}
        <AnimatePresence>
          {open ? (
            <motion.div
              ref={panelRef}
              id={panelId}
              role="menu"
              aria-label={ariaLabel}
              initial={
                reduceMotion
                  ? false
                  : {
                      opacity: 0,
                      y: -6,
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
                      y: -4,
                      scale: 0.985,
                    }
              }
              transition={{
                duration: reduceMotion ? 0 : 0.18,
                ease: [0.22, 1, 0.36, 1],
              }}
              className={cn(
                'absolute top-full z-50 mt-2 min-w-56 overflow-hidden rounded-2xl border border-line bg-surface p-1.5 shadow-lift',
                align === 'start' ? 'left-0' : 'right-0',
                panelClassName,
              )}
            >
              {children}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </DropdownContext.Provider>
  )
}

export function DropdownLabel({ children, className }) {
  return (
    <p className={cn('type-eyebrow px-2.5 pb-1.5 pt-1 text-faint', className)}>
      {children}
    </p>
  )
}

export function DropdownSeparator({ className }) {
  return <div className={cn('my-1 h-px bg-line', className)} aria-hidden="true" />
}

export function DropdownItem({
  children,
  icon: Icon,
  to,
  href,
  onClick,
  tone = 'default',
  className,
  ...props
}) {
  const context = useContext(DropdownContext)
  const Component = to ? Link : href ? 'a' : 'button'

  const handleClick = (event) => {
    onClick?.(event)
    context?.close()
  }

  return (
    <Component
      {...(to ? { to } : href ? { href } : { type: 'button' })}
      role="menuitem"
      onClick={handleClick}
      className={cn(
        'flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium transition-colors',
        tone === 'danger'
          ? 'text-danger-600 hover:bg-danger-50'
          : 'text-ink-soft hover:bg-surface-muted hover:text-ink',
        className,
      )}
      {...props}
    >
      {Icon ? (
        <Icon
          className={cn(
            'size-3.5 shrink-0',
            tone === 'danger' ? 'text-danger-500' : 'text-muted',
          )}
          aria-hidden="true"
        />
      ) : null}
      <span className="min-w-0 flex-1">{children}</span>
    </Component>
  )
}

export default Dropdown
