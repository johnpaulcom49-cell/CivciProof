import { Children, cloneElement, isValidElement, useId } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/utils/cn'

const controlBase =
  'w-full rounded-xl border bg-surface text-sm text-ink shadow-[inset_0_1px_1px_rgba(23,36,31,0.02)] transition-[border-color,box-shadow,background-color] duration-200 placeholder:text-faint disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-muted'

const controlTone = {
  default:
    'border-line hover:border-line-strong focus:border-brand-400 focus:ring-4 focus:ring-brand-100/70 focus-visible:outline-none',
  invalid:
    'border-danger-500/70 focus:border-danger-500 focus:ring-4 focus:ring-danger-100/70 focus-visible:outline-none',
}

export function Input({
  className,
  invalid = false,
  icon: Icon,
  type = 'text',
  ...props
}) {
  return (
    <span className="relative block">
      {Icon ? (
        <Icon
          className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-faint"
          aria-hidden="true"
        />
      ) : null}
      <input
        type={type}
        aria-invalid={invalid || undefined}
        className={cn(
          controlBase,
          controlTone[invalid ? 'invalid' : 'default'],
          'h-11 px-3.5',
          Icon && 'pl-10',
          className,
        )}
        {...props}
      />
    </span>
  )
}

export function Textarea({
  className,
  invalid = false,
  rows = 4,
  ...props
}) {
  return (
    <textarea
      rows={rows}
      aria-invalid={invalid || undefined}
      className={cn(
        controlBase,
        controlTone[invalid ? 'invalid' : 'default'],
        'min-h-28 resize-y px-3.5 py-3 leading-relaxed',
        className,
      )}
      {...props}
    />
  )
}

export function Select({
  className,
  invalid = false,
  children,
  ...props
}) {
  return (
    <span className="relative block">
      <select
        aria-invalid={invalid || undefined}
        className={cn(
          controlBase,
          controlTone[invalid ? 'invalid' : 'default'],
          'h-11 appearance-none px-3.5 pr-10',
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-faint"
        aria-hidden="true"
      />
    </span>
  )
}

/**
 * Shared label / hint / error rhythm for every form control. The control can
 * be passed as a render function or as a single element; both receive the
 * generated id and aria wiring.
 */
export function FormField({
  children,
  label,
  hint,
  error,
  required = false,
  optional = false,
  id,
  className,
  labelClassName,
}) {
  const generatedId = useId()
  const controlId = id || generatedId
  const hintId = hint ? `${controlId}-hint` : undefined
  const errorId = error ? `${controlId}-error` : undefined
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined

  let control = children

  if (typeof children === 'function') {
    control = children({
      id: controlId,
      invalid: Boolean(error),
      'aria-describedby': describedBy,
    })
  } else if (isValidElement(children) && Children.count(children) === 1) {
    control = cloneElement(children, {
      id: children.props.id || controlId,
      invalid: children.props.invalid ?? Boolean(error),
      'aria-describedby': children.props['aria-describedby'] || describedBy,
    })
  }

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label ? (
        <label
          htmlFor={controlId}
          className={cn(
            'flex items-baseline justify-between gap-3 text-xs font-semibold text-ink',
            labelClassName,
          )}
        >
          <span>
            {label}
            {required ? (
              <span className="ml-1 text-danger-500" aria-hidden="true">
                *
              </span>
            ) : null}
          </span>
          {optional ? (
            <span className="text-[0.65rem] font-normal text-faint">
              Optional
            </span>
          ) : null}
        </label>
      ) : null}
      {control}
      {error ? (
        <p id={errorId} className="text-[0.68rem] leading-relaxed text-danger-600">
          {error}
        </p>
      ) : null}
      {hint && !error ? (
        <p id={hintId} className="text-[0.68rem] leading-relaxed text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

export default FormField
