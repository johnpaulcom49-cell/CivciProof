import { motion, useReducedMotion } from 'framer-motion'
import { cn } from '@/utils/cn'

const EASE_OUT = [0.22, 1, 0.36, 1]

/**
 * A section-level entrance. Motion is intentionally subtle: a short fade and
 * a small upward drift. It runs once when 15% of the element is visible.
 */
export function Reveal({
  children,
  className,
  delay = 0,
  y = 16,
  amount = 0.15,
  once = true,
  as = 'div',
  ...props
}) {
  const reduceMotion = useReducedMotion()
  const Component = motion[as] || motion.div

  return (
    <Component
      initial={
        reduceMotion
          ? false
          : {
              opacity: 0,
              y,
            }
      }
      whileInView={
        reduceMotion
          ? undefined
          : {
              opacity: 1,
              y: 0,
            }
      }
      viewport={{
        once,
        amount,
        margin: '0px 0px -60px 0px',
      }}
      transition={{
        duration: reduceMotion ? 0 : 0.55,
        delay: reduceMotion ? 0 : delay,
        ease: EASE_OUT,
      }}
      className={cn(className)}
      {...props}
    >
      {children}
    </Component>
  )
}

/**
 * Parent for staggered card collections. Pair with <StaggerItem>.
 */
export function StaggerGroup({
  children,
  className,
  stagger = 0.075,
  delayChildren = 0.04,
  amount = 0.12,
  once = true,
  as = 'div',
  ...props
}) {
  const reduceMotion = useReducedMotion()
  const Component = motion[as] || motion.div

  return (
    <Component
      initial={reduceMotion ? false : 'hidden'}
      whileInView={reduceMotion ? undefined : 'visible'}
      viewport={{
        once,
        amount,
        margin: '0px 0px -50px 0px',
      }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: reduceMotion ? 0 : stagger,
            delayChildren: reduceMotion ? 0 : delayChildren,
          },
        },
      }}
      className={cn(className)}
      {...props}
    >
      {children}
    </Component>
  )
}

export function StaggerItem({
  children,
  className,
  y = 14,
  as = 'div',
  ...props
}) {
  const reduceMotion = useReducedMotion()
  const Component = motion[as] || motion.div

  return (
    <Component
      variants={{
        hidden: reduceMotion
          ? { opacity: 1, y: 0 }
          : {
              opacity: 0,
              y,
            },
        visible: {
          opacity: 1,
          y: 0,
          transition: {
            duration: reduceMotion ? 0 : 0.45,
            ease: EASE_OUT,
          },
        },
      }}
      className={cn(className)}
      {...props}
    >
      {children}
    </Component>
  )
}

/**
 * Route-level transition used by AppLayout. AnimatePresence handles the exit.
 */
export function PageTransition({ children }) {
  const reduceMotion = useReducedMotion()

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduceMotion ? undefined : { opacity: 0, y: -6 }}
      transition={{
        duration: reduceMotion ? 0 : 0.22,
        ease: EASE_OUT,
      }}
    >
      {children}
    </motion.div>
  )
}

export default Reveal
