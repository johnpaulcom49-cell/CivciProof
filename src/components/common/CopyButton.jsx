import { useEffect, useRef, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { Button } from '@/components/common/Button'
import { useNotifications } from '@/context/NotificationContext'
import { copyToClipboard } from '@/utils/clipboard'
import { cn } from '@/utils/cn'

export function CopyButton({
  value,
  label = 'Copy',
  copiedLabel = 'Copied',
  iconOnly = false,
  size = 'sm',
  variant = 'ghost',
  className,
  disabled,
}) {
  const { notify } = useNotifications()
  const [copied, setCopied] = useState(false)
  const timerRef = useRef(null)

  useEffect(
    () => () => {
      if (timerRef.current) window.clearTimeout(timerRef.current)
    },
    [],
  )

  const handleCopy = async () => {
    try {
      await copyToClipboard(value)
      setCopied(true)
      notify({
        variant: 'success',
        title: 'Copied to clipboard',
        duration: 2600,
      })
      if (timerRef.current) window.clearTimeout(timerRef.current)
      timerRef.current = window.setTimeout(() => setCopied(false), 2000)
    } catch {
      notify({
        variant: 'error',
        title: 'Could not copy',
        description: 'Select the value manually and copy it instead.',
      })
    }
  }

  return (
    <Button
      variant={variant}
      size={size}
      onClick={handleCopy}
      disabled={disabled || !value}
      className={cn('shrink-0', className)}
      aria-label={copied ? copiedLabel : `${label} ${value || ''}`.trim()}
    >
      {copied ? (
        <Check className="size-3.5" aria-hidden="true" />
      ) : (
        <Copy className="size-3.5" aria-hidden="true" />
      )}
      {iconOnly ? null : <span>{copied ? copiedLabel : label}</span>}
    </Button>
  )
}

export default CopyButton
