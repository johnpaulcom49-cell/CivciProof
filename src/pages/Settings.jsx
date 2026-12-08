import { useState } from 'react'
import {
  AlertTriangle,
  ArrowUpRight,
  Blocks,
  Coins,
  Database,
  ExternalLink,
  Globe2,
  KeyRound,
  LogOut,
  Network,
  RefreshCw,
  ShieldCheck,
  Wallet,
} from 'lucide-react'
import appConfig, { isEscrowConfigured } from '@/config/env'
import { Badge } from '@/components/common/Badge'
import { Button, buttonStyles } from '@/components/common/Button'
import { Card } from '@/components/common/Card'
import { CopyButton } from '@/components/common/CopyButton'
import { Skeleton } from '@/components/common/Spinner'
import { PageContainer } from '@/components/layout/PageContainer'
import { PageHeader } from '@/components/layout/PageHeader'
import { useNetwork } from '@/context/NetworkContext'
import { useWallet } from '@/context/WalletContext'
import { explorerAddressUrl } from '@/services/chain'
import { formatInteger, formatTokenAmount, shortenAddress } from '@/utils/format'
import { cn } from '@/utils/cn'

function SettingRow({ label, value, copyValue, link, mono = true, hint }) {
  return (
    <div className="flex flex-col gap-1 border-b border-line py-3 last:border-b-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div>
        <p className="text-xs font-medium text-ink-soft">{label}</p>
        {hint ? <p className="mt-0.5 text-[0.65rem] text-faint">{hint}</p> : null}
      </div>
      <div className="flex min-w-0 items-center gap-1.5 sm:justify-end">
        <span
          className={cn(
            'truncate text-right text-xs text-ink',
            mono && 'font-mono',
          )}
        >
          {value}
        </span>
        {copyValue ? (
          <CopyButton
            value={copyValue}
            iconOnly
            size="xs"
            label={`Copy ${label}`}
            className="-my-1 text-faint"
          />
        ) : null}
        {link ? (
          <a
            href={link}
            target="_blank"
            rel="noreferrer"
            className="grid size-7 place-items-center rounded-lg text-faint transition hover:bg-surface-muted hover:text-ink"
            aria-label={`Open ${label}`}
          >
            <ExternalLink className="size-3" aria-hidden="true" />
          </a>
        ) : null}
      </div>
    </div>
  )
}

export function Settings() {
  const wallet = useWallet()
  const network = useNetwork()
  const [switching, setSwitching] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  const snapshot = network.snapshot
  const isBalanceLoading =
    wallet.isConnected &&
    (wallet.balanceStatus === 'idle' || wallet.balanceStatus === 'loading')

  const handleSwitch = async () => {
    setSwitching(true)
    await wallet.switchNetwork()
    setSwitching(false)
  }

  const handleRefresh = async () => {
    setRefreshing(true)
    await wallet.refreshBalance()
    setRefreshing(false)
  }

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Workspace configuration"
        title="Settings"
        description="Network details, wallet access and deployment readiness for this CivicProof environment."
        actions={
          <>
            <Badge variant="gold" dot>
              Testnet only
            </Badge>
            <Badge variant="outline">
              {appConfig.environment}
            </Badge>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-faint">
                Connectivity
              </p>
              <h2 className="mt-1.5 font-display text-xl font-semibold tracking-[-0.02em] text-ink">
                Network configuration
              </h2>
            </div>
            <Badge
              variant={
                network.status === 'ready'
                  ? 'success'
                  : network.status === 'loading'
                    ? 'warning'
                    : 'danger'
              }
              size="sm"
              dot
            >
              {network.status === 'ready'
                ? 'Live'
                : network.status === 'loading'
                  ? 'Syncing'
                  : 'Offline'}
            </Badge>
          </div>

          <div className="mt-4">
            <SettingRow label="Network name" value={appConfig.chain.name} mono={false} />
            <SettingRow
              label="Chain ID"
              value={String(snapshot?.chainId ?? appConfig.chain.id)}
              copyValue={String(appConfig.chain.id)}
            />
            <SettingRow
              label="RPC URL"
              value={appConfig.chain.rpcUrl}
              copyValue={appConfig.chain.rpcUrl}
              hint={
                snapshot
                  ? `Latest block ${formatInteger(snapshot.blockNumber)}`
                  : 'Reading network status…'
              }
            />
            <SettingRow
              label="Block explorer"
              value={appConfig.chain.explorerUrl.replace('https://', '')}
              link={appConfig.chain.explorerUrl}
              mono={false}
            />
            <SettingRow
              label="Gas token"
              value={`${appConfig.chain.nativeCurrency.symbol} · ${appConfig.chain.nativeCurrency.decimals} decimals`}
              mono={false}
              hint="Required by standard wallet accounts for gas."
            />
            <SettingRow
              label="Faucet"
              value="Official QDay faucet"
              link={appConfig.links.faucet}
              mono={false}
            />
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={handleSwitch}
              loading={switching}
              disabled={!wallet.isWalletAvailable}
            >
              <Network className="size-3.5" aria-hidden="true" />
              Add / switch in wallet
            </Button>
            <button
              type="button"
              onClick={() => network.refresh()}
              className={buttonStyles({ variant: 'ghost', size: 'sm' })}
            >
              <RefreshCw
                className={cn(
                  'size-3.5',
                  network.status === 'loading' && 'animate-spin',
                )}
                aria-hidden="true"
              />
              Refresh reads
            </button>
          </div>

          {network.error ? (
            <p className="mt-3 flex items-start gap-2 rounded-xl border border-danger-100 bg-danger-50 p-3 text-[0.68rem] leading-relaxed text-danger-600">
              <AlertTriangle
                className="mt-0.5 size-3.5 shrink-0"
                aria-hidden="true"
              />
              {network.error}
            </p>
          ) : null}
        </Card>

        <Card className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-faint">
                Account access
              </p>
              <h2 className="mt-1.5 font-display text-xl font-semibold tracking-[-0.02em] text-ink">
                Wallet & balance
              </h2>
            </div>
            <span className="grid size-9 place-items-center rounded-xl bg-brand-50 text-brand-700">
              <Wallet className="size-4" aria-hidden="true" />
            </span>
          </div>

          {wallet.isConnected ? (
            <>
              <div className="mt-4 flex items-center gap-3 rounded-2xl border border-line bg-surface-raised p-3.5">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-700 font-mono text-[0.65rem] font-bold text-white">
                  {wallet.address.slice(2, 4).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-mono text-xs font-semibold text-ink">
                      {shortenAddress(wallet.address, 8, 6)}
                    </p>
                    <Badge
                      variant={
                        wallet.isCorrectNetwork ? 'success' : 'warning'
                      }
                      size="sm"
                      dot
                    >
                      {wallet.isCorrectNetwork ? 'Correct network' : 'Wrong network'}
                    </Badge>
                  </div>
                  <p className="mt-0.5 truncate text-[0.65rem] text-faint">
                    {wallet.address}
                  </p>
                </div>
                <CopyButton
                  value={wallet.address}
                  iconOnly
                  size="xs"
                  label="Copy address"
                />
              </div>

              <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-line p-4">
                <div>
                  <p className="text-[0.62rem] font-semibold uppercase tracking-[0.17em] text-faint">
                    {appConfig.token.symbol} balance
                  </p>
                  <div className="mt-2 flex items-baseline gap-1.5">
                    {isBalanceLoading ? (
                      <Skeleton className="h-7 w-24" />
                    ) : (
                      <p className="font-display text-2xl font-semibold leading-none tracking-[-0.02em] text-ink">
                        {wallet.balanceStatus === 'error'
                          ? 'Unavailable'
                          : formatTokenAmount(wallet.balance, {
                              maximumFractionDigits:
                                Number(wallet.balance) > 0 &&
                                Number(wallet.balance) < 0.01
                                  ? 6
                                  : 2,
                            })}
                      </p>
                    )}
                    <span className="text-[0.68rem] text-faint">
                      {appConfig.token.symbol}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[0.63rem] text-muted">
                    Read live from the token contract.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleRefresh}
                  disabled={refreshing}
                  className="grid size-8 place-items-center rounded-lg border border-line bg-surface text-muted transition hover:bg-surface-muted hover:text-ink disabled:opacity-50"
                  aria-label="Refresh token balance"
                >
                  <RefreshCw
                    className={cn('size-3.5', refreshing && 'animate-spin')}
                    aria-hidden="true"
                  />
                </button>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <a
                  href={explorerAddressUrl(wallet.address)}
                  target="_blank"
                  rel="noreferrer"
                  className={buttonStyles({ variant: 'outline', size: 'sm' })}
                >
                  View address
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </a>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={wallet.disconnect}
                  className="text-danger-600 hover:bg-danger-50 hover:text-danger-600"
                >
                  <LogOut className="size-3.5" aria-hidden="true" />
                  Disconnect
                </Button>
              </div>

              {!wallet.isCorrectNetwork ? (
                <div className="mt-3 flex items-start gap-2 rounded-xl border border-warning-100 bg-warning-50 p-3">
                  <AlertTriangle
                    className="mt-0.5 size-3.5 shrink-0 text-warning-500"
                    aria-hidden="true"
                  />
                  <p className="text-[0.68rem] leading-relaxed text-warning-600">
                    Switch to {appConfig.chain.name} before signing any CivicProof
                    transaction.
                  </p>
                </div>
              ) : null}
            </>
          ) : (
            <div className="mt-5">
              <div className="rounded-2xl border border-line bg-surface-raised p-4">
                <p className="text-sm font-semibold text-ink">
                  {wallet.isWalletAvailable
                    ? 'No wallet connected'
                    : 'No EVM wallet detected'}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  {wallet.isWalletAvailable
                    ? 'Connect an EVM wallet to read your tUSD8 balance and access wallet-gated areas.'
                    : 'Install MetaMask or another EVM-compatible wallet, then refresh this page.'}
                </p>
                {wallet.isWalletAvailable ? (
                  <Button
                    className="mt-4"
                    onClick={wallet.connect}
                    loading={wallet.status === 'connecting'}
                  >
                    <Wallet className="size-4" aria-hidden="true" />
                    Connect wallet
                  </Button>
                ) : (
                  <a
                    href="https://metamask.io/download/"
                    target="_blank"
                    rel="noreferrer"
                    className={buttonStyles({
                      variant: 'outline',
                      size: 'sm',
                      className: 'mt-4',
                    })}
                  >
                    Get MetaMask
                    <ExternalLink className="size-3" aria-hidden="true" />
                  </a>
                )}
              </div>
              <p className="mt-4 text-[0.65rem] leading-relaxed text-muted">
                CivicProof requests only a public address and transaction
                signatures. It never requests or stores private keys or seed
                phrases.
              </p>
            </div>
          )}
        </Card>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-faint">
                Deployment readiness
              </p>
              <h2 className="mt-1.5 font-display text-xl font-semibold tracking-[-0.02em] text-ink">
                Contract addresses
              </h2>
            </div>
            <span className="grid size-9 place-items-center rounded-xl bg-surface-muted text-ink-soft">
              <Blocks className="size-4" aria-hidden="true" />
            </span>
          </div>

          <div className="mt-4">
            <SettingRow
              label="tUSD8 token"
              value={shortenAddress(appConfig.token.address, 10, 8)}
              copyValue={appConfig.token.address}
              link={explorerAddressUrl(appConfig.token.address)}
              hint="Official testnet token · 6 decimals"
            />
            <SettingRow
              label="CivicProof escrow"
              value={
                isEscrowConfigured
                  ? shortenAddress(appConfig.contracts.escrow, 10, 8)
                  : 'Not deployed'
              }
              copyValue={appConfig.contracts.escrow}
              link={
                isEscrowConfigured
                  ? explorerAddressUrl(appConfig.contracts.escrow)
                  : undefined
              }
              hint={
                isEscrowConfigured
                  ? 'Configured through VITE_CIVICPROOF_CONTRACT_ADDRESS'
                  : 'Set VITE_CIVICPROOF_CONTRACT_ADDRESS after deployment'
              }
            />
            <SettingRow
              label="Indexed projects"
              value="Registry pending"
              mono={false}
              hint="No simulated project records are loaded."
            />
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-xl border border-gold-200/70 bg-gold-100/45 p-3.5">
            <AlertTriangle
              className="mt-0.5 size-3.5 shrink-0 text-gold-600"
              aria-hidden="true"
            />
            <p className="text-[0.67rem] leading-relaxed text-gold-600">
              Contracts will be deployed to QDay Aevum testnet only. Verify every
              address against the official QDay links before approving a
              transaction.
            </p>
          </div>
        </Card>

        <Card className="bg-surface-raised p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-faint">
                Data integrity
              </p>
              <h2 className="mt-1.5 font-display text-xl font-semibold tracking-[-0.02em] text-ink">
                Environment & safeguards
              </h2>
            </div>
            <span className="grid size-9 place-items-center rounded-xl bg-brand-50 text-brand-700">
              <ShieldCheck className="size-4" aria-hidden="true" />
            </span>
          </div>

          <div className="mt-4 space-y-3.5">
            {[
              {
                title: 'Live reads only',
                text: 'Network status and tUSD8 balances are read directly from the configured RPC.',
                icon: Database,
              },
              {
                title: 'No custody',
                text: 'CivicProof never holds your funds or asks for a private key.',
                icon: KeyRound,
              },
              {
                title: 'Testnet economics',
                text: `tUSD8 and ${appConfig.chain.nativeCurrency.symbol} have no real monetary value.`,
                icon: Coins,
              },
              {
                title: 'Public network',
                text: appConfig.chain.name,
                icon: Globe2,
              },
            ].map((item) => {
              const Icon = item.icon
              return (
                <div key={item.title} className="flex gap-3">
                  <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg border border-line bg-surface text-brand-700">
                    <Icon className="size-3.5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-ink">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-[0.67rem] leading-relaxed text-muted">
                      {item.text}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>

          <p className="mt-4 border-t border-line pt-3 text-[0.62rem] font-medium uppercase tracking-[0.14em] text-faint">
            Environment · {appConfig.environment} · Stage 1
          </p>
        </Card>
      </div>
    </PageContainer>
  )
}

export default Settings
