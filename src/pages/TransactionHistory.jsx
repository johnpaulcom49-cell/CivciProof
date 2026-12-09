import {
  ArrowUpRight,
  BadgeCheck,
  CircleDot,
  HandCoins,
  Info,
  ShieldCheck,
  Wallet,
} from 'lucide-react'
import appConfig from '@/config/env'
import { Badge } from '@/components/common/Badge'
import { Card } from '@/components/common/Card'
import { buttonStyles } from '@/components/common/Button'
import { PageContainer } from '@/components/layout/PageContainer'
import { PageHeader } from '@/components/layout/PageHeader'
import {
  Reveal,
  StaggerGroup,
  StaggerItem,
} from '@/components/motion/MotionPrimitives'
import { TransactionActivity } from '@/components/dashboard/TransactionActivity'
import { demoTransactions } from '@/data/demoProjects'
import { useWallet } from '@/context/WalletContext'
import { explorerAddressUrl } from '@/services/chain'
import { shortenAddress } from '@/utils/format'

const futureEvents = [
  {
    title: 'Contributions',
    text: 'tUSD8 sent to a project escrow from your connected wallet.',
    icon: HandCoins,
  },
  {
    title: 'Verification decisions',
    text: 'Reviewer approvals or rejections recorded against a milestone.',
    icon: ShieldCheck,
  },
  {
    title: 'Escrow releases',
    text: 'Contract payments to a contractor after conditions are met.',
    icon: BadgeCheck,
  },
]

export function TransactionHistory() {
  const wallet = useWallet()

  return (
    <PageContainer>
      <PageHeader
        eyebrow="On-chain activity"
        title="Transaction history"
        description="A preview ledger for interface development, paired with live wallet and network status. Sample rows are clearly labelled and do not represent on-chain transactions."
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
              Chain {wallet.chainId ?? '—'}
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
            Open in explorer
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </a>
        }
      />

      <Reveal className="mb-4 flex items-start gap-3 rounded-2xl border border-lime-300/70 bg-lime-100/55 px-4 py-3.5">
        <Info
          className="mt-0.5 size-4 shrink-0 text-lime-600"
          aria-hidden="true"
        />
        <p className="text-[0.72rem] leading-relaxed text-lime-600">
          <span className="font-semibold">Demo preview.</span> Transaction rows
          on this page are sample data. Your wallet address, chain ID and
          explorer link below are real QDay Aevum Testnet reads.
        </p>
      </Reveal>

      <StaggerGroup className="grid gap-3.5 sm:grid-cols-3">
        <StaggerItem className="h-full">
          <div className="h-full rounded-2xl border border-line bg-surface p-5 shadow-soft transition-[border-color,box-shadow] duration-300 hover:border-brand-200 hover:shadow-lift">
            <p className="type-eyebrow text-faint">Sample ledger rows</p>
            <p className="type-metric mt-4 text-ink">
              {demoTransactions.length}
            </p>
            <p className="mt-2 text-[0.65rem] leading-relaxed text-muted">
              Clearly labelled demo entries for layout preview.
            </p>
          </div>
        </StaggerItem>
        <StaggerItem className="h-full">
          <div className="h-full rounded-2xl border border-line bg-surface p-5 shadow-soft transition-[border-color,box-shadow] duration-300 hover:border-brand-200 hover:shadow-lift">
            <p className="type-eyebrow text-faint">Network</p>
            <p className="mt-4 font-display text-lg font-bold leading-tight tracking-[-0.025em] text-ink">
              {appConfig.chain.shortName}
            </p>
            <p className="mt-2 text-[0.65rem] leading-relaxed text-muted">
              Chain {appConfig.chain.id} · real testnet reads
            </p>
          </div>
        </StaggerItem>
        <StaggerItem className="h-full">
          <div className="h-full rounded-2xl border border-line bg-surface p-5 shadow-soft transition-[border-color,box-shadow] duration-300 hover:border-brand-200 hover:shadow-lift">
            <p className="type-eyebrow text-faint">Explorer source</p>
            <p className="mt-4 truncate font-mono text-[0.72rem] font-medium text-ink-soft">
              {appConfig.chain.explorerUrl.replace('https://', '')}
            </p>
            <p className="mt-2 text-[0.65rem] leading-relaxed text-muted">
              The authoritative record of wallet activity.
            </p>
          </div>
        </StaggerItem>
      </StaggerGroup>

      <Reveal className="mt-4">
        <TransactionActivity />
      </Reveal>

      <Reveal className="mt-4 grid gap-4 lg:grid-cols-[1.55fr_0.9fr]">
        <Card className="p-5 sm:p-6" interactive>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="type-eyebrow text-faint">Data standard</p>
              <h2 className="mt-1.5 font-display text-xl font-bold tracking-[-0.03em] text-ink">
                Preview rows, real explorer
              </h2>
            </div>
            <span className="grid size-9 place-items-center rounded-xl bg-mint text-brand-700">
              <ShieldCheck className="size-4" aria-hidden="true" />
            </span>
          </div>
          <ul className="mt-4 space-y-3 text-xs leading-relaxed text-ink-soft">
            <li className="flex gap-2.5">
              <HandCoins
                className="mt-0.5 size-3.5 shrink-0 text-brand-600"
                aria-hidden="true"
              />
              Each sample row carries a Demo reference that will not resolve on
              a block explorer.
            </li>
            <li className="flex gap-2.5">
              <BadgeCheck
                className="mt-0.5 size-3.5 shrink-0 text-brand-600"
                aria-hidden="true"
              />
              Real transactions will appear only after you sign one from your
              connected wallet.
            </li>
            <li className="flex gap-2.5">
              <Wallet
                className="mt-0.5 size-3.5 shrink-0 text-brand-600"
                aria-hidden="true"
              />
              CivicProof never invents hashes, timestamps or balances.
            </li>
          </ul>
        </Card>

        <Card className="p-5 sm:p-6" interactive>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="type-eyebrow text-faint">Event sources</p>
              <h2 className="mt-1.5 font-display text-xl font-bold tracking-[-0.03em] text-ink">
                What will appear here
              </h2>
            </div>
            <span className="grid size-9 place-items-center rounded-xl bg-mint text-brand-700">
              <CircleDot className="size-4" aria-hidden="true" />
            </span>
          </div>
          <ul className="mt-4 divide-y divide-line">
            {futureEvents.map((event) => {
              const Icon = event.icon
              return (
                <li key={event.title} className="flex gap-3 py-3 first:pt-1">
                  <Icon
                    className="mt-0.5 size-3.5 shrink-0 text-brand-600"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs font-semibold text-ink">
                      {event.title}
                    </p>
                    <p className="mt-0.5 text-[0.68rem] leading-relaxed text-muted">
                      {event.text}
                    </p>
                  </div>
                </li>
              )
            })}
          </ul>
          <p className="mt-3 rounded-xl border border-line bg-surface-raised p-3 text-[0.67rem] leading-relaxed text-muted">
            Explorer data is the source of truth. If CivicProof and the explorer
            ever disagree, trust the chain.
          </p>
        </Card>
      </Reveal>
    </PageContainer>
  )
}

export default TransactionHistory
