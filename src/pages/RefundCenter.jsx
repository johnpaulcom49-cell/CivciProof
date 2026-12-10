import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Coins,
  ExternalLink,
  HandCoins,
  ReceiptText,
  RefreshCw,
  Undo2,
  Wallet,
} from 'lucide-react'
import { Badge, StatusBadge } from '@/components/common/Badge'
import { Button, buttonStyles } from '@/components/common/Button'
import { EmptyState } from '@/components/common/EmptyState'
import { PageContainer } from '@/components/layout/PageContainer'
import { PageHeader } from '@/components/layout/PageHeader'
import { Reveal } from '@/components/motion/MotionPrimitives'
import { TransactionProgress } from '@/components/web3/TransactionProgress'
import { useEscrowAction } from '@/hooks/useEscrowAction'
import { useWallet } from '@/context/WalletContext'
import { explorerTxUrl } from '@/services/chain'
import {
  claimRefund,
  isEscrowConfigured,
  readWalletContributions,
  refundReasonForProject,
} from '@/services/escrow'
import {
  formatTokenAmount,
  shortenAddress,
} from '@/utils/format'

function RefundRow({ row, onChanged, onClaimed }) {
  const action = useEscrowAction({ onChanged })
  const reason = refundReasonForProject(row)

  const claim = async () => {
    const result = await action.run(
      ({ provider, onStatus }) =>
        claimRefund({
          provider,
          contractProjectId: row.contractProjectId,
          onStatus,
        }),
      {
        title: 'Refund claimed',
        description: `The contract transferred ${formatTokenAmount(
          row.contribution,
          { maximumFractionDigits: 6 },
        )} tUSD8 to your wallet.`,
        successDescription:
          'Your recorded contribution was transferred by the escrow contract and zeroed to prevent a double claim.',
      },
    )
    if (result) {
      onClaimed?.({
        id: row.id,
        name: row.name,
        amount: row.contribution,
        hash: result.hash,
      })
    }
  }

  return (
    <article className="rounded-3xl border border-line bg-surface p-4 shadow-soft sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusBadge status={row.status} size="xs">
              {row.stateLabel}
            </StatusBadge>
            <Badge variant="warning" size="xs">
              Refundable
            </Badge>
            <span className="font-mono text-[0.58rem] text-faint">
              #{row.contractProjectId}
            </span>
          </div>
          <h3 className="mt-1.5 truncate font-display text-lg font-bold tracking-[-0.03em] text-ink">
            {row.name}
          </h3>
          <p className="mt-0.5 text-[0.62rem] text-muted">
            {row.community || 'Community project'}
            {row.location ? ` · ${row.location}` : ''}
          </p>
        </div>
        <Link
          to={`/projects/${row.id}`}
          className="inline-flex items-center gap-1 text-[0.66rem] font-semibold text-brand-700 hover:text-brand-600"
        >
          View project
          <ArrowUpRight className="size-3" aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
        <div className="rounded-xl border border-line bg-surface-raised p-2.5">
          <p className="text-[0.55rem] font-semibold uppercase tracking-[0.12em] text-faint">
            Your contribution
          </p>
          <p className="mt-0.5 font-display text-sm font-bold text-ink">
            {formatTokenAmount(row.contribution, {
              maximumFractionDigits: 6,
            })}{' '}
            tUSD8
          </p>
        </div>
        <div className="rounded-xl border border-line bg-surface-raised p-2.5">
          <p className="text-[0.55rem] font-semibold uppercase tracking-[0.12em] text-faint">
            Refund reason
          </p>
          <p className="mt-0.5 text-[0.64rem] font-medium leading-relaxed text-ink-soft">
            {reason || 'The contract opened refunds for this project.'}
          </p>
        </div>
        <div className="rounded-xl border border-line bg-surface-raised p-2.5">
          <p className="text-[0.55rem] font-semibold uppercase tracking-[0.12em] text-faint">
            Funding
          </p>
          <p className="mt-0.5 text-[0.64rem] font-medium text-ink-soft">
            {formatTokenAmount(row.raised, { maximumFractionDigits: 2 })} of{' '}
            {formatTokenAmount(row.target, { maximumFractionDigits: 2 })} tUSD8
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button size="sm" onClick={claim} loading={action.busy}>
          <Undo2 className="size-3.5" aria-hidden="true" />
          Claim refund
        </Button>
        <span className="text-[0.61rem] text-faint">
          The contract pays exactly the recorded amount and prevents a second
          claim.
        </span>
      </div>

      <TransactionProgress
        status={action.txStatus}
        hash={action.txHash}
        error={action.error}
      />
    </article>
  )
}

export function RefundCenter() {
  const wallet = useWallet()
  const [result, setResult] = useState({
    status: isEscrowConfigured ? 'idle' : 'unconfigured',
    rows: [],
  })
  const [refreshKey, setRefreshKey] = useState(0)
  const [claimed, setClaimed] = useState([])

  useEffect(() => {
    if (!isEscrowConfigured || !wallet.address) return undefined

    let active = true
    readWalletContributions(wallet.address)
      .then((rows) => {
        if (!active) return
        setResult({ status: 'ready', rows })
      })
      .catch(() => {
        if (!active) return
        setResult({ status: 'error', rows: [] })
      })

    return () => {
      active = false
    }
  }, [wallet.address, wallet.isCorrectNetwork, refreshKey])

  const status = !isEscrowConfigured
    ? 'unconfigured'
    : !wallet.address
      ? 'idle'
      : result.status === 'idle'
        ? 'loading'
        : result.status

  const refundable = useMemo(
    () => result.rows.filter((row) => row.claimable),
    [result.rows],
  )
  const total = refundable.reduce((sum, row) => sum + row.contribution, 0)

  const refresh = () => setRefreshKey((value) => value + 1)

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Recovery"
        title="Refund centre"
        description="When funding fails, verification fails or a dispute resolves to refunds, each contributor can claim exactly their recorded contribution from the escrow contract."
        meta={
          <span className="inline-flex flex-wrap items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-[0.68rem] text-muted">
            <Wallet className="size-3.5 text-brand-600" aria-hidden="true" />
            <span className="font-mono text-ink-soft">
              {shortenAddress(wallet.address, 6, 4)}
            </span>
            <Badge variant="success" size="sm" dot>
              {wallet.isCorrectNetwork ? 'QDay Aevum' : 'Switch network'}
            </Badge>
          </span>
        }
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={refresh}
            disabled={status === 'loading'}
          >
            <RefreshCw
              className={`size-3.5 ${status === 'loading' ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            Refresh
          </Button>
        }
      />

      <Reveal className="mb-4 flex flex-col gap-3 rounded-2xl border border-warning-100 bg-warning-50 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning-500" aria-hidden="true" />
          <p className="text-[0.72rem] leading-relaxed text-warning-600">
            <span className="font-semibold">Contract-held funds.</span> Refunds
            are paid by the escrow contract, not by CivicProof. A wallet can claim
            only the amount it contributed to a refundable project.
          </p>
        </div>
        {status === 'unconfigured' ? (
          <span className="shrink-0 rounded-full border border-warning-200 bg-surface px-3 py-1.5 text-[0.66rem] font-semibold text-warning-600">
            Contract not configured
          </span>
        ) : (
          <span className="shrink-0 rounded-full border border-warning-200 bg-surface px-3 py-1.5 text-[0.66rem] font-semibold text-warning-600">
            {formatTokenAmount(total, { maximumFractionDigits: 6 })} tUSD8 claimable
          </span>
        )}
      </Reveal>

      {status === 'unconfigured' ? (
        <EmptyState
          icon={Coins}
          eyebrow="Contract not configured"
          title="Refunds cannot be read"
          description="Add VITE_CIVICPROOF_CONTRACT_ADDRESS to this build before refund records can be loaded."
          action={
            <Link
              to="/settings"
              className={buttonStyles({ variant: 'primary', size: 'md' })}
            >
              Network settings
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          }
        />
      ) : status === 'loading' ? (
        <div className="space-y-3">
          {[0, 1].map((index) => (
            <div
              key={index}
              className="h-44 animate-pulse rounded-3xl border border-line bg-surface-raised"
            />
          ))}
        </div>
      ) : status === 'error' ? (
        <p className="rounded-2xl border border-danger-100 bg-danger-50 px-4 py-3 text-[0.72rem] leading-relaxed text-danger-600">
          Refund records could not be read from the escrow contract. Check the
          configured contract address and network.
        </p>
      ) : refundable.length ? (
        <div className="space-y-3">
          {refundable.map((row) => (
            <RefundRow
              key={row.id}
              row={row}
              onChanged={refresh}
              onClaimed={(claim) =>
                setClaimed((current) => [claim, ...current])
              }
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={HandCoins}
          eyebrow="No refunds available"
          title="This wallet has no claimable refund"
          description="Refunds appear only when the contract moves a project to Refundable and this wallet has a recorded contribution. Contributions that are still in live escrow are not refundable."
          action={
            <>
              <Link
                to="/contributions"
                className={buttonStyles({ variant: 'primary', size: 'md' })}
              >
                My contributions
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
              <Link
                to="/projects"
                className={buttonStyles({ variant: 'outline', size: 'md' })}
              >
                Browse projects
              </Link>
            </>
          }
        />
      )}

      {claimed.length ? (
        <Reveal className="mt-5 rounded-3xl border border-success-100 bg-success-50/60 p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-4 text-success-600" aria-hidden="true" />
            <h2 className="font-display text-base font-bold text-ink">
              Refund transactions confirmed this session
            </h2>
          </div>
          <ul className="mt-3 divide-y divide-success-100/70">
            {claimed.map((item) => (
              <li
                key={`${item.id}-${item.hash}`}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5"
              >
                <span className="min-w-0">
                  <span className="block truncate text-[0.68rem] font-semibold text-ink">
                    {item.name}
                  </span>
                  <span className="block text-[0.6rem] text-muted">
                    {formatTokenAmount(item.amount, {
                      maximumFractionDigits: 6,
                    })}{' '}
                    tUSD8 refunded
                  </span>
                </span>
                <a
                  href={explorerTxUrl(item.hash)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-mono text-[0.62rem] font-semibold text-brand-700 underline decoration-brand-300 underline-offset-2 hover:text-brand-600"
                >
                  {shortenAddress(item.hash, 8, 6)}
                  <ExternalLink className="size-3" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </Reveal>
      ) : null}

      <Reveal className="mt-5 flex flex-col items-start justify-between gap-3 rounded-2xl border border-line bg-surface/70 px-4 py-3.5 sm:flex-row sm:items-center sm:px-5">
        <p className="text-[0.68rem] leading-relaxed text-muted">
          <span className="font-semibold text-ink">Need the full trail?</span>{' '}
          Every contribution and refund event is linked to its QDay Aevum
          transaction on the project page and in transaction history.
        </p>
        <Link
          to="/transactions"
          className={buttonStyles({ variant: 'ghost', size: 'sm' })}
        >
          <ReceiptText className="size-3.5" aria-hidden="true" />
          Transaction history
        </Link>
      </Reveal>
    </PageContainer>
  )
}

export default RefundCenter
