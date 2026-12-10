import { useState } from 'react'
import { Landmark, Wallet, XCircle } from 'lucide-react'
import { Button } from '@/components/common/Button'
import { TransactionProgress } from '@/components/web3/TransactionProgress'
import { useNotifications } from '@/context/NotificationContext'
import { useWallet } from '@/context/WalletContext'
import {
  cancelProject,
  closeFunding,
  describeEscrowError,
} from '@/services/escrow'
import { shortenAddress } from '@/utils/format'
import { cn } from '@/utils/cn'

const STATE = { Funding: 0, Funded: 1 }

/**
 * Funding-lifecycle actions only (close / cancel).
 *
 * Completion submission, verifier voting, disputes, resolution, payment
 * release and refunds live in VerificationReviewCard / RefundCenter so there
 * is exactly one implementation of each contract call on a page.
 */
export function ProjectActionsPanel({ project, onChanged }) {
  const wallet = useWallet()
  const { notify } = useNotifications()
  const [busy, setBusy] = useState(false)
  const [txStatus, setTxStatus] = useState('idle')
  const [txHash, setTxHash] = useState(null)
  const [error, setError] = useState('')

  const address = wallet.address?.toLowerCase() || ''
  const state = project?.state
  const isCreator = Boolean(
    address && project?.creator?.toLowerCase() === address,
  )
  const hasContributors = Number(project?.contributors || 0) > 0

  if (!project?.isOnChain) return null
  if (state !== STATE.Funding && state !== STATE.Funded) return null

  const run = async (action, successTitle, successDescription) => {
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
    setError('')
    setTxHash(null)
    setTxStatus('wallet')

    try {
      const result = await action({
        provider: wallet.provider,
        contractProjectId: project.contractProjectId,
        onStatus: (status, payload) => {
          setTxStatus(status)
          if (payload?.hash) setTxHash(payload.hash)
        },
      })
      setTxStatus('confirmed')
      setTxHash(result.hash)
      notify({
        variant: 'success',
        title: successTitle,
        description: successDescription,
      })
      await wallet.refreshBalances?.()
      await onChanged?.()
    } catch (actionError) {
      const message = describeEscrowError(actionError)
      setError(message)
      setTxStatus('failed')
      notify({
        variant: 'error',
        title: 'Action not completed',
        description: message,
      })
    } finally {
      setBusy(false)
    }
  }

  const canCancel = isCreator && !hasContributors
  const Icon = canCancel ? XCircle : Landmark

  return (
    <div className="space-y-3">
      {!wallet.isConnected ? (
        <p className="flex items-start gap-2 rounded-2xl border border-line bg-surface px-4 py-3 text-[0.66rem] leading-relaxed text-muted">
          <Wallet className="mt-0.5 size-3.5 shrink-0 text-brand-600" aria-hidden="true" />
          Connected wallet roles decide which contract actions appear here.
          {project.creator ? ` Creator ${shortenAddress(project.creator, 6, 4)}` : ''}
          {project.contractor
            ? ` · Contractor ${shortenAddress(project.contractor, 6, 4)}`
            : ''}
        </p>
      ) : null}

      <div
        className={cn(
          'rounded-2xl border p-4 sm:p-5',
          canCancel
            ? 'border-line bg-surface-raised'
            : 'border-brand-100 bg-mint/35',
        )}
      >
        <div className="flex items-start gap-2.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-800 text-white">
            <Icon className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-ink">
              {canCancel ? 'Cancel unfunded project' : 'Close the funding window'}
            </h3>
            <p className="mt-0.5 text-[0.66rem] leading-relaxed text-muted">
              {canCancel
                ? 'Only the creator can cancel while the project has no contributions and is still in funding.'
                : 'After the funding deadline, anyone can close funding. The contract then either awaits completion or opens refunds.'}
            </p>
          </div>
        </div>
        <div className="mt-4">
          {canCancel ? (
            <Button
              variant="outline"
              size="sm"
              loading={busy}
              onClick={() =>
                run(
                  (options) => cancelProject(options),
                  'Project cancelled',
                  'The project is now closed in the contract.',
                )
              }
            >
              Cancel project
            </Button>
          ) : (
            <Button
              size="sm"
              loading={busy}
              onClick={() =>
                run(
                  (options) => closeFunding(options),
                  'Funding window closed',
                  'The project state was updated from the contract receipt.',
                )
              }
            >
              Close funding
            </Button>
          )}
        </div>
      </div>

      <TransactionProgress status={txStatus} hash={txHash} error={error} />
    </div>
  )
}

export default ProjectActionsPanel
