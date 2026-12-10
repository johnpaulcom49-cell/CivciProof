import { useState } from 'react'
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Coins,
  Info,
  ShieldCheck,
  Wallet,
} from 'lucide-react'
import appConfig from '@/config/env'
import { Badge } from '@/components/common/Badge'
import { Button } from '@/components/common/Button'
import { FormField, Input } from '@/components/common/FormField'
import { TransactionProgress } from '@/components/web3/TransactionProgress'
import { useNotifications } from '@/context/NotificationContext'
import { useWallet } from '@/context/WalletContext'
import {
  approveEscrowAllowance,
  contributeToProject,
  describeEscrowError,
  prepareContribution,
} from '@/services/escrow'
import { formatTokenAmount } from '@/utils/format'
import { contributionsApi, isApiConfigured } from '@/services/api'

function ReviewRow({ label, value, mono = false }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-line py-2 last:border-b-0">
      <span className="text-[0.66rem] text-muted">{label}</span>
      <span
        className={
          mono
            ? 'max-w-[65%] break-all text-right font-mono text-[0.66rem] font-medium text-ink'
            : 'max-w-[65%] text-right text-[0.66rem] font-semibold text-ink'
        }
      >
        {value}
      </span>
    </div>
  )
}

export function ContributePanel({ project, onConfirmed }) {
  const wallet = useWallet()
  const { notify } = useNotifications()
  const [amount, setAmount] = useState('')
  const [review, setReview] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [txStatus, setTxStatus] = useState('idle')
  const [txHash, setTxHash] = useState(null)
  const [completed, setCompleted] = useState(false)

  const accepting = project?.state === 0 || project?.state === 1

  if (!project?.isOnChain || !accepting) return null

  const handleReview = async (event) => {
    event.preventDefault()
    setError('')
    setCompleted(false)

    let account = wallet.address
    if (!account) {
      account = await wallet.connect()
      if (!account) return
    }
    if (!wallet.isCorrectNetwork) {
      const switched = await wallet.switchNetwork()
      if (!switched) return
    }

    setBusy(true)
    try {
      const next = await prepareContribution({
        project,
        amount,
        walletAddress: account,
      })
      setReview(next)
      setTxStatus('idle')
    } catch (reviewError) {
      setError(describeEscrowError(reviewError))
    } finally {
      setBusy(false)
    }
  }

  const handleContribute = async () => {
    if (!review) return
    setBusy(true)
    setError('')

    try {
      if (review.needsApproval) {
        await approveEscrowAllowance({
          provider: wallet.provider,
          amount: review.amountFormatted,
          onStatus: (status, payload) => {
            setTxStatus(status)
            if (payload?.hash) setTxHash(payload.hash)
          },
        })
        // Re-read the allowance so the contribution is only submitted after
        // the approval receipt is confirmed.
        const refreshed = await prepareContribution({
          project,
          amount: review.amountFormatted,
          walletAddress: wallet.address,
        })
        setReview(refreshed)
      }

      const result = await contributeToProject({
        provider: wallet.provider,
        contractProjectId: project.contractProjectId,
        amountRaw: review.amountRaw,
        onStatus: (status, payload) => {
          setTxStatus(status)
          if (payload?.hash) setTxHash(payload.hash)
        },
      })

      setTxStatus('confirmed')
      setTxHash(result.hash)
      setCompleted(true)
      setReview(null)
      setAmount('')
      notify({
        variant: 'success',
        title: 'Contribution confirmed',
        description: `${review.amountFormatted} tUSD8 is now held in the CivicProof escrow contract.`,
      })
      await wallet.refreshBalances()

      // Ask the backend to independently verify + record this contribution.
      // The chain transaction is already final; a backend failure only
      // delays the DB record (event sync reconciles it later).
      if (isApiConfigured && wallet.backendUser) {
        try {
          await contributionsApi.verify(result.hash)
        } catch (backendError) {
          notify({
            variant: 'info',
            title: 'Backend recording pending',
            description:
              backendError?.message ||
              'The contribution is confirmed on-chain; the backend will reconcile it from chain events.',
          })
        }
      }

      onConfirmed?.(result.project)
    } catch (submitError) {
      const message = describeEscrowError(submitError)
      setError(message)
      setTxStatus('failed')
      notify({
        variant: 'error',
        title: 'Contribution not completed',
        description: message,
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="rounded-2xl border border-brand-100 bg-mint/35 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <span className="grid size-9 place-items-center rounded-xl bg-brand-800 text-white">
            <Coins className="size-4" aria-hidden="true" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-semibold text-ink">
                Contribute tUSD8
              </h3>
              <Badge variant="success" size="xs" dot>
                Real escrow
              </Badge>
            </div>
            <p className="mt-0.5 text-[0.66rem] leading-relaxed text-muted">
              Funds move into the CivicProof escrow contract. The contractor
              cannot withdraw until verification and the challenge period pass.
            </p>
          </div>
        </div>
        <span className="rounded-full border border-line bg-surface px-2.5 py-1 text-[0.6rem] font-semibold text-muted">
          {formatTokenAmount(project.raised, { maximumFractionDigits: 6 })} /{' '}
          {formatTokenAmount(project.target, { maximumFractionDigits: 6 })} tUSD8
        </span>
      </div>

      {completed ? (
        <div className="mt-4 rounded-xl border border-success-100 bg-success-50 p-3">
          <p className="flex items-center gap-2 text-xs font-semibold text-success-600">
            <CheckCircle2 className="size-4" aria-hidden="true" />
            Contribution confirmed on QDay Aevum
          </p>
          <p className="mt-1 text-[0.65rem] leading-relaxed text-muted">
            The escrow balance and your contributor record have been refreshed
            from the contract.
          </p>
          <TransactionProgress status="confirmed" hash={txHash} />
        </div>
      ) : review ? (
        <div className="mt-4">
          <div className="rounded-xl border border-line bg-surface px-3.5 py-1">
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
              label="Escrow contract"
              value={project.publication.contractAddress}
              mono
            />
            <ReviewRow
              label="Wallet balance"
              value={`${formatTokenAmount(review.balanceFormatted, {
                maximumFractionDigits: 6,
              })} tUSD8`}
            />
            <ReviewRow
              label="Allowance"
              value={
                review.needsApproval
                  ? 'Approval required before contribution'
                  : 'Sufficient'
              }
            />
          </div>

          {review.needsApproval ? (
            <p className="mt-3 flex items-start gap-2 rounded-xl border border-warning-100 bg-warning-50 p-3 text-[0.65rem] leading-relaxed text-warning-600">
              <AlertTriangle
                className="mt-0.5 size-3.5 shrink-0"
                aria-hidden="true"
              />
              Your wallet will first approve the escrow contract to move this
              amount of tUSD8. After that receipt confirms, you will approve the
              contribution transaction.
            </p>
          ) : null}

          <p className="mt-3 flex items-start gap-1.5 text-[0.63rem] leading-relaxed text-muted">
            <ShieldCheck
              className="mt-0.5 size-3 shrink-0 text-brand-600"
              aria-hidden="true"
            />
            {wallet.walletLabel} shows every transaction for approval. Nothing
            is submitted silently.
          </p>

          {error ? (
            <p className="mt-2 rounded-lg border border-danger-100 bg-danger-50 px-3 py-2 text-[0.66rem] leading-relaxed text-danger-600">
              {error}
            </p>
          ) : null}

          <TransactionProgress
            status={txStatus}
            hash={txHash}
            error={error}
          />

          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" onClick={handleContribute} loading={busy}>
              <Wallet className="size-3.5" aria-hidden="true" />
              {review.needsApproval
                ? 'Approve then contribute'
                : 'Confirm contribution'}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setReview(null)
                setError('')
                setTxStatus('idle')
              }}
              disabled={busy}
            >
              Back
            </Button>
          </div>
        </div>
      ) : (
        <form className="mt-4 space-y-3" onSubmit={handleReview}>
          <FormField
            label="Contribution amount"
            hint="tUSD8 has 6 decimals. Your balance is read from the token contract."
            error={error || undefined}
          >
            {({ id, invalid, ...aria }) => (
              <div className="relative">
                <Input
                  id={id}
                  invalid={invalid}
                  {...aria}
                  type="number"
                  min="0"
                  step="0.000001"
                  inputMode="decimal"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  placeholder="100.00"
                  className="pr-20"
                />
                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[0.65rem] font-semibold text-faint">
                  tUSD8
                </span>
              </div>
            )}
          </FormField>

          {!wallet.isConnected ? (
            <p className="flex items-start gap-2 rounded-xl border border-line bg-surface p-3 text-[0.65rem] leading-relaxed text-muted">
              <Info className="mt-0.5 size-3.5 shrink-0 text-brand-600" aria-hidden="true" />
              Connect your wallet and switch to {appConfig.chain.name} before
              contributing.
            </p>
          ) : null}

          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" size="sm" loading={busy}>
              Continue
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </Button>
            <span className="text-[0.62rem] text-faint">
              Review the amount before any wallet prompt appears.
            </span>
          </div>
        </form>
      )}
    </div>
  )
}

export default ContributePanel
