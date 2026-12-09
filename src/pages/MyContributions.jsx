import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  Coins,
  ExternalLink,
  HandCoins,
  RefreshCw,
  ReceiptText,
  ShieldCheck,
  Wallet,
} from 'lucide-react'
import appConfig from '@/config/env'
import { Badge, StatusBadge } from '@/components/common/Badge'
import { Card } from '@/components/common/Card'
import { Skeleton } from '@/components/common/Spinner'
import { buttonStyles } from '@/components/common/Button'
import { PageContainer } from '@/components/layout/PageContainer'
import { PageHeader } from '@/components/layout/PageHeader'
import { Reveal, StaggerGroup, StaggerItem } from '@/components/motion/MotionPrimitives'
import { useWallet } from '@/context/WalletContext'
import { demoContributions } from '@/data/demoProjects'
import { explorerAddressUrl } from '@/services/chain'
import { formatInteger, formatTokenAmount, shortenAddress } from '@/utils/format'
import { cn } from '@/utils/cn'

export function MyContributions() {
  const wallet = useWallet()
  const [refreshing, setRefreshing] = useState(false)

  const isLoading =
    wallet.balanceStatus === 'idle' || wallet.balanceStatus === 'loading'
  const isError = wallet.balanceStatus === 'error'

  const handleRefresh = async () => {
    setRefreshing(true)
    await wallet.refreshBalance()
    setRefreshing(false)
  }

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Your activity"
        title="My contributions"
        description="A wallet-scoped view of the tUSD8 you have committed to community infrastructure. The contribution rows below are clearly labelled sample data for interface preview."
        meta={
          <span className="inline-flex flex-wrap items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-[0.68rem] text-muted">
            <Wallet className="size-3.5 text-brand-600" aria-hidden="true" />
            <span className="font-mono text-ink-soft">
              {shortenAddress(wallet.address, 6, 4)}
            </span>
            <Badge
              variant={wallet.isCorrectNetwork ? 'success' : 'warning'}
              size="sm"
              dot
            >
              {wallet.isCorrectNetwork ? 'QDay Aevum' : 'Switch network'}
            </Badge>
          </span>
        }
        actions={
          <a
            href={explorerAddressUrl(wallet.address)}
            target="_blank"
            rel="noreferrer"
            className={buttonStyles({ variant: 'outline', size: 'sm' })}
          >
            View wallet
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
        }
      />

      <StaggerGroup className="grid gap-3.5 sm:grid-cols-3">
        <StaggerItem className="h-full">
          <div className="relative h-full overflow-hidden rounded-2xl bg-pine-950 p-5 text-white shadow-panel">
            <div
              className="absolute inset-0 bg-grid-fine opacity-30"
              aria-hidden="true"
            />
            <div className="relative">
              <div className="flex items-start justify-between">
                <p className="type-eyebrow text-white/40">
                  tUSD8 wallet balance
                </p>
                <button
                  type="button"
                  onClick={handleRefresh}
                  disabled={refreshing}
                  className="grid size-7 place-items-center rounded-lg border border-white/8 bg-white/5 text-white/45 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
                  aria-label="Refresh balance"
                >
                  <RefreshCw
                    className={cn('size-3', refreshing && 'animate-spin')}
                    aria-hidden="true"
                  />
                </button>
              </div>
              <div className="mt-4 flex items-baseline gap-1.5">
                {isLoading ? (
                  <Skeleton className="h-8 w-24 bg-white/10" />
                ) : (
                  <p className="type-metric text-white">
                    {isError
                      ? '—'
                      : formatTokenAmount(wallet.balance, {
                          maximumFractionDigits:
                            Number(wallet.balance) > 0 &&
                            Number(wallet.balance) < 0.01
                              ? 6
                              : 2,
                        })}
                  </p>
                )}
                <span className="text-[0.68rem] text-white/40">
                  {appConfig.token.symbol}
                </span>
              </div>
              <p className="mt-2 text-[0.65rem] text-white/35">
                {isError
                  ? 'Balance read failed — use refresh.'
                  : 'Live read from QDay Aevum'}
              </p>
            </div>
          </div>
        </StaggerItem>

        <StaggerItem className="h-full">
          <div className="h-full rounded-2xl border border-line bg-surface p-5 shadow-soft transition-[border-color,box-shadow] duration-300 hover:border-brand-200 hover:shadow-lift">
            <div className="flex items-start justify-between">
              <p className="type-eyebrow text-faint">Sample contributions</p>
              <span className="grid size-7 place-items-center rounded-lg bg-mint text-brand-700">
                <HandCoins className="size-3.5" aria-hidden="true" />
              </span>
            </div>
            <p className="type-metric mt-4 text-ink">
              {formatInteger(
                demoContributions.reduce(
                  (sum, contribution) => sum + contribution.amount,
                  0,
                ),
              )}
            </p>
            <p className="mt-2 text-[0.65rem] leading-relaxed text-muted">
              tUSD8 across {demoContributions.length} preview rows — not escrow
              events.
            </p>
          </div>
        </StaggerItem>

        <StaggerItem className="h-full">
          <div className="h-full rounded-2xl border border-line bg-surface p-5 shadow-soft transition-[border-color,box-shadow] duration-300 hover:border-brand-200 hover:shadow-lift">
            <div className="flex items-start justify-between">
              <p className="type-eyebrow text-faint">Wallet network</p>
              <span className="grid size-7 place-items-center rounded-lg bg-mint text-brand-700">
                <ShieldCheck className="size-3.5" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-4 font-display text-lg font-bold leading-tight tracking-[-0.025em] text-ink">
              {wallet.isCorrectNetwork
                ? appConfig.chain.shortName
                : 'Wrong network'}
            </p>
            <p className="mt-2 text-[0.65rem] leading-relaxed text-muted">
              Chain {wallet.chainId ?? 'unknown'} · expected {appConfig.chain.id}
            </p>
          </div>
        </StaggerItem>
      </StaggerGroup>

      <Reveal className="mt-4 grid gap-4 lg:grid-cols-[1.55fr_0.9fr]">
        <Card className="p-5 sm:p-6" interactive>
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <p className="type-eyebrow text-faint">Preview ledger</p>
                <Badge variant="lime" size="xs">
                  Demo
                </Badge>
              </div>
              <h2 className="mt-1.5 font-display text-xl font-bold tracking-[-0.03em] text-ink">
                Recent sample contributions
              </h2>
            </div>
            <span className="grid size-9 place-items-center rounded-xl bg-mint text-brand-700">
              <ReceiptText className="size-4" aria-hidden="true" />
            </span>
          </div>

          <ul className="mt-4 divide-y divide-line">
            {demoContributions.map((contribution) => (
              <li key={contribution.id}>
                <Link
                  to={`/projects/${contribution.projectId}`}
                  className="group flex items-center gap-3 py-3.5"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-surface-muted text-brand-700 transition group-hover:bg-mint">
                    <HandCoins className="size-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold text-ink transition group-hover:text-brand-800">
                      {contribution.projectName}
                    </span>
                    <span className="mt-0.5 block text-[0.63rem] text-muted">
                      {contribution.date} ·{' '}
                      <StatusBadge
                        status={
                          contribution.status === 'Awaiting release'
                            ? 'verification'
                            : 'funding'
                        }
                        size="xs"
                      >
                        {contribution.status}
                      </StatusBadge>
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block font-display text-sm font-bold text-ink">
                      {formatInteger(contribution.amount)}
                    </span>
                    <span className="block text-[0.58rem] text-faint">
                      tUSD8
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>

          <div className="mt-3 flex flex-wrap gap-2 border-t border-line pt-4">
            <Link
              to="/projects"
              className={buttonStyles({ variant: 'primary', size: 'sm' })}
            >
              Discover projects
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
            <Link
              to="/transactions"
              className={buttonStyles({ variant: 'outline', size: 'sm' })}
            >
              Transaction history
            </Link>
          </div>
        </Card>

        <Card className="p-5 sm:p-6" interactive>
          <p className="type-eyebrow text-faint">Data standard</p>
          <h2 className="mt-1.5 font-display text-xl font-bold tracking-[-0.03em] text-ink">
            Real balance, labelled preview rows
          </h2>
          <ul className="mt-4 space-y-3 text-xs leading-relaxed text-ink-soft">
            <li className="flex gap-2.5">
              <Coins
                className="mt-0.5 size-3.5 shrink-0 text-brand-600"
                aria-hidden="true"
              />
              The tUSD8 balance above is read live from the token contract for
              your connected address.
            </li>
            <li className="flex gap-2.5">
              <ReceiptText
                className="mt-0.5 size-3.5 shrink-0 text-brand-600"
                aria-hidden="true"
              />
              Contribution rows in this preview are sample data and are not
              escrow events.
            </li>
            <li className="flex gap-2.5">
              <ShieldCheck
                className="mt-0.5 size-3.5 shrink-0 text-brand-600"
                aria-hidden="true"
              />
              CivicProof never invents transaction hashes or wallet balances.
            </li>
          </ul>
          <a
            href={appConfig.links.faucet}
            target="_blank"
            rel="noreferrer"
            className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 hover:text-brand-600"
          >
            Get testnet tokens
            <ArrowUpRight className="size-3" aria-hidden="true" />
          </a>
        </Card>
      </Reveal>
    </PageContainer>
  )
}

export default MyContributions
