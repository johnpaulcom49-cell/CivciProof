import { useState } from 'react'
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react'
import appConfig from '@/config/env'
import { Badge } from '@/components/common/Badge'
import { Button, buttonStyles } from '@/components/common/Button'
import { CopyButton } from '@/components/common/CopyButton'
import { FormField, Input } from '@/components/common/FormField'
import { useNotifications } from '@/context/NotificationContext'
import { useWallet } from '@/context/WalletContext'
import { explorerTxUrl } from '@/services/chain'
import {
  describeTokenError,
  formatTokenUnits,
  sendTokenTransfer,
  validateTokenTransfer,
} from '@/services/token'
import { formatTokenAmount, shortenAddress } from '@/utils/format'

function ReviewRow({ label, value, mono = false }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-line py-2 last:border-b-0">
      <span className="text-[0.68rem] text-muted">{label}</span>
      <span
        className={
          mono
            ? 'max-w-[62%] break-all text-right font-mono text-[0.68rem] font-medium text-ink'
            : 'max-w-[62%] text-right text-[0.68rem] font-semibold text-ink'
        }
      >
        {value}
      </span>
    </div>
  )
}

/**
 * Explicit, user-initiated tUSD8 transfer. The review step exists so no amount
 * or recipient is ever sent to the wallet without the person seeing it first.
 */
export function TokenTransfer({ onSuccess }) {
  const wallet = useWallet()
  const { notify } = useNotifications()
  const [expanded, setExpanded] = useState(false)
  const [to, setTo] = useState('')
  const [amount, setAmount] = useState('')
  const [review, setReview] = useState(null)
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [txHash, setTxHash] = useState(null)

  if (!wallet.isConnected) return null

  const recipientError =
    error && /recipient|address|42-character/i.test(error) ? error : undefined
  const amountError = error && !recipientError ? error : undefined

  const reset = () => {
    setTo('')
    setAmount('')
    setReview(null)
    setError('')
    setTxHash(null)
  }

  const handleReview = (event) => {
    event.preventDefault()
    setError('')
    try {
      const nextReview = validateTokenTransfer({
        to,
        amount,
        balance: wallet.balance,
      })
      setReview(nextReview)
    } catch (validationError) {
      setError(validationError.message)
    }
  }

  const handleSend = async () => {
    if (!review) return

    setSending(true)
    setError('')

    try {
      const result = await sendTokenTransfer({
        provider: wallet.provider,
        to: review.to,
        amount: review.amountRaw,
      })
      setTxHash(result.hash)
      setReview(null)
      setTo('')
      setAmount('')
      notify({
        variant: 'success',
        title: 'Transfer submitted',
        description: `${review.amountFormatted} tUSD8 is pending confirmation on ${appConfig.chain.name}.`,
      })
      await wallet.refreshBalances()
      onSuccess?.()
    } catch (sendError) {
      const message = describeTokenError(sendError)
      setError(message)
      notify({
        variant: 'error',
        title: 'Transfer not sent',
        description: message,
      })
    } finally {
      setSending(false)
    }
  }

  if (!expanded && !txHash) {
    return (
      <button
        type="button"
        onClick={() => setExpanded(true)}
        className="mt-3 flex w-full items-center justify-between gap-3 rounded-2xl border border-line bg-surface-raised px-4 py-3 text-left transition hover:border-brand-200 hover:bg-mint/40"
      >
        <span className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-lg bg-mint text-brand-700">
            <Send className="size-3.5" aria-hidden="true" />
          </span>
          <span>
            <span className="block text-xs font-semibold text-ink">
              Send tUSD8
            </span>
            <span className="block text-[0.62rem] text-muted">
              Review the recipient and amount before your wallet signs.
            </span>
          </span>
        </span>
        <ArrowUpRight className="size-3.5 text-faint" aria-hidden="true" />
      </button>
    )
  }

  return (
    <div className="mt-3 rounded-2xl border border-line bg-surface-raised p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-lg bg-mint text-brand-700">
            <Send className="size-3.5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-semibold text-ink">Send tUSD8</p>
            <p className="text-[0.62rem] text-muted">
              {appConfig.token.symbol} · {appConfig.token.decimals} decimals
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setExpanded(false)
            reset()
          }}
          className="grid size-7 place-items-center rounded-lg text-faint transition hover:bg-surface-muted hover:text-ink"
          aria-label="Close transfer form"
        >
          <X className="size-3.5" aria-hidden="true" />
        </button>
      </div>

      {txHash ? (
        <div className="mt-4">
          <div className="flex items-start gap-2.5 rounded-xl border border-brand-100 bg-mint/70 p-3">
            <CheckCircle2
              className="mt-0.5 size-4 shrink-0 text-brand-600"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-ink">
                Transfer submitted
              </p>
              <p className="mt-0.5 text-[0.65rem] leading-relaxed text-muted">
                The wallet broadcast the transaction. It is not final until the
                network confirms it.
              </p>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-line bg-surface px-3 py-2.5">
            <span className="truncate font-mono text-[0.66rem] text-ink-soft">
              {shortenAddress(txHash, 10, 8)}
            </span>
            <CopyButton
              value={txHash}
              iconOnly
              size="xs"
              label="Copy transaction hash"
              className="text-faint"
            />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <a
              href={explorerTxUrl(txHash)}
              target="_blank"
              rel="noreferrer"
              className={buttonStyles({ variant: 'outline', size: 'sm' })}
            >
              View transaction
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </a>
            <Button variant="ghost" size="sm" onClick={reset}>
              Send another
            </Button>
          </div>
        </div>
      ) : review ? (
        <div className="mt-4">
          <div className="rounded-xl border border-line bg-surface px-3.5 py-1">
            <ReviewRow
              label="Recipient"
              value={shortenAddress(review.to, 10, 8)}
              mono
            />
            <ReviewRow
              label="Amount"
              value={`${formatTokenAmount(review.amountFormatted, {
                maximumFractionDigits: 6,
              })} tUSD8`}
            />
            <ReviewRow
              label="Base units"
              value={`${review.amountRaw.toString()} (6 decimals)`}
              mono
            />
            <ReviewRow label="Network" value={appConfig.chain.name} />
            <ReviewRow
              label="From"
              value={shortenAddress(wallet.address, 8, 6)}
              mono
            />
          </div>

          <p className="mt-3 flex items-start gap-1.5 text-[0.64rem] leading-relaxed text-muted">
            <ShieldCheck
              className="mt-0.5 size-3 shrink-0 text-brand-600"
              aria-hidden="true"
            />
            {wallet.walletLabel} will show this transaction for approval. It is
            not submitted silently.
          </p>

          {error ? (
            <p className="mt-2 rounded-lg border border-danger-100 bg-danger-50 px-3 py-2 text-[0.68rem] leading-relaxed text-danger-600">
              {error}
            </p>
          ) : null}

          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" onClick={handleSend} loading={sending}>
              <Send className="size-3.5" aria-hidden="true" />
              Confirm in wallet
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setReview(null)
                setError('')
              }}
              disabled={sending}
            >
              Back
            </Button>
          </div>
        </div>
      ) : (
        <form className="mt-4 space-y-3" onSubmit={handleReview}>
          {!wallet.isCorrectNetwork ? (
            <div className="flex items-start gap-2 rounded-xl border border-warning-100 bg-warning-50 p-3">
              <AlertTriangle
                className="mt-0.5 size-3.5 shrink-0 text-warning-500"
                aria-hidden="true"
              />
              <div>
                <p className="text-[0.68rem] leading-relaxed text-warning-600">
                  Your wallet is on{' '}
                  {wallet.connectedChainName || `chain ${wallet.chainId}`}.
                  Switch to {appConfig.chain.name} before sending.
                </p>
                <Button
                  size="xs"
                  variant="outline"
                  className="mt-2"
                  onClick={wallet.switchNetwork}
                >
                  Switch network
                </Button>
              </div>
            </div>
          ) : null}

          <FormField
            label="Recipient address"
            error={recipientError}
          >
            <Input
              value={to}
              onChange={(event) => setTo(event.target.value)}
              placeholder="0x…"
              autoComplete="off"
              spellCheck={false}
              disabled={sending || !wallet.isCorrectNetwork}
            />
          </FormField>

          <FormField
            label="Amount"
            error={amountError}
            hint={`Available: ${formatTokenAmount(wallet.balance, {
              maximumFractionDigits: 6,
            })} tUSD8`}
          >
            {({ id, invalid, 'aria-describedby': describedBy }) => (
              <div className="flex items-center gap-2">
                <Input
                  id={id}
                  invalid={invalid}
                  aria-describedby={describedBy}
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  inputMode="decimal"
                  placeholder="0.00"
                  autoComplete="off"
                  disabled={sending || !wallet.isCorrectNetwork}
                />
                <button
                  type="button"
                  onClick={() =>
                    setAmount(String(Math.max(Number(wallet.balance) || 0, 0)))
                  }
                  className={buttonStyles({
                    variant: 'outline',
                    size: 'sm',
                    className: 'h-11 shrink-0',
                  })}
                  disabled={sending || !wallet.isCorrectNetwork}
                >
                  Max
                </button>
              </div>
            )}
          </FormField>

          <div className="flex items-center justify-between gap-3">
            <Badge variant="brand" size="xs">
              {formatTokenUnits(10000000n)} tUSD8 = 10,000,000 base units
            </Badge>
            <Button
              type="submit"
              size="sm"
              disabled={sending || !wallet.isCorrectNetwork}
            >
              Review transfer
            </Button>
          </div>
        </form>
      )}
    </div>
  )
}

export default TokenTransfer
