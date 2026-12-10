import { useState } from 'react'
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  ExternalLink,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Wallet,
} from 'lucide-react'
import appConfig from '@/config/env'
import { Badge } from '@/components/common/Badge'
import { Button, buttonStyles } from '@/components/common/Button'
import { CopyButton } from '@/components/common/CopyButton'
import { Modal } from '@/components/common/Modal'
import { Skeleton } from '@/components/common/Spinner'
import { useWallet } from '@/context/WalletContext'
import { explorerAddressUrl } from '@/services/chain'
import { shortenAddress, formatTokenAmount } from '@/utils/format'
import { cn } from '@/utils/cn'

function NetworkFact({ label, value, copyValue }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line py-2.5 last:border-b-0">
      <span className="text-xs text-muted">{label}</span>
      <span className="flex min-w-0 items-center gap-1 text-right text-xs font-medium text-ink">
        <span className="truncate font-mono">{value}</span>
        {copyValue ? (
          <CopyButton
            value={copyValue}
            iconOnly
            label={`Copy ${label}`}
            size="xs"
            className="-my-1 text-faint"
          />
        ) : null}
      </span>
    </div>
  )
}

export function WalletModal({ open, onClose }) {
  const wallet = useWallet()
  const [switching, setSwitching] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  const isBalanceLoading =
    wallet.isConnected &&
    (wallet.balanceStatus === 'idle' || wallet.balanceStatus === 'loading')
  const isNativeBalanceLoading =
    wallet.isConnected &&
    (wallet.nativeBalanceStatus === 'idle' ||
      wallet.nativeBalanceStatus === 'loading')

  const handleConnect = async () => {
    const connectedAddress = await wallet.connect()
    if (connectedAddress) {
      onClose()
    }
  }

  const handleSwitch = async () => {
    setSwitching(true)
    const switched = await wallet.switchNetwork()
    setSwitching(false)
    if (switched) onClose()
  }

  const handleRefreshBalance = async () => {
    setRefreshing(true)
    await wallet.refreshBalance()
    setRefreshing(false)
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={wallet.isConnected ? 'Your wallet' : 'Connect a wallet'}
      description={
        wallet.isConnected
          ? 'This wallet session is held in memory only. CivicProof never asks for your seed phrase or private key.'
          : `CivicProof uses an EVM wallet to sign real testnet transactions on ${appConfig.chain.name}.`
      }
      footer={
        <div className="flex w-full items-start gap-2 text-[0.68rem] leading-relaxed text-muted">
          <ShieldCheck
            className="mt-0.5 size-3.5 shrink-0 text-brand-600"
            aria-hidden="true"
          />
          <p>
            Testnet only. tUSD8 and tQDAY have no real monetary value. Never
            enter a seed phrase into any website.
          </p>
        </div>
      }
    >
      {!wallet.isWalletAvailable ? (
        <div className="space-y-4">
          <div className="flex gap-3 rounded-2xl border border-warning-100 bg-warning-50 p-4">
            <AlertTriangle
              className="mt-0.5 size-5 shrink-0 text-warning-500"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-semibold text-ink">
                No EVM wallet was detected
              </p>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                Install MetaMask or another EVM-compatible browser wallet, then
                refresh this page. CivicProof connects through the wallet&apos;s
                standard provider interface.
              </p>
              <a
                href="https://metamask.io/download/"
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 hover:text-brand-600"
              >
                Get MetaMask
                <ExternalLink className="size-3" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="rounded-2xl border border-line bg-surface-raised p-4">
            <p className="mb-1 type-eyebrow text-faint">
              Network to add manually
            </p>
            <NetworkFact label="Network" value={appConfig.chain.name} />
            <NetworkFact
              label="Chain ID"
              value={String(appConfig.chain.id)}
              copyValue={String(appConfig.chain.id)}
            />
            <NetworkFact
              label="RPC URL"
              value={appConfig.chain.rpcUrl}
              copyValue={appConfig.chain.rpcUrl}
            />
            <NetworkFact label="Currency" value="tQDAY" />
          </div>
        </div>
      ) : wallet.isConnected ? (
        <div className="space-y-4">
          <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface-raised p-3.5">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-700 font-mono text-xs font-bold text-white shadow-inner">
              {wallet.address.slice(2, 4).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-mono text-sm font-semibold text-ink">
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
              <p className="mt-0.5 truncate text-[0.68rem] text-faint">
                {wallet.address}
              </p>
            </div>
            <CopyButton
              value={wallet.address}
              iconOnly
              label="Copy wallet address"
              size="sm"
            />
          </div>

          {!wallet.isCorrectNetwork ? (
            <div className="flex flex-col gap-3 rounded-2xl border border-warning-100 bg-warning-50 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex gap-2.5">
                <AlertTriangle
                  className="mt-0.5 size-4 shrink-0 text-warning-500"
                  aria-hidden="true"
                />
                <p className="text-xs leading-relaxed text-ink-soft">
                  Your wallet is connected to{' '}
                  <span className="font-semibold text-ink">
                    {wallet.connectedChainName || `chain ${wallet.chainId ?? 'unknown'}`}
                  </span>
                  {wallet.connectedChainName
                    ? ` (chain ${wallet.chainId})`
                    : ''}
                  . Switch to {appConfig.chain.name} to contribute or verify.
                </p>
              </div>
              <Button
                size="sm"
                variant="primary"
                onClick={handleSwitch}
                loading={switching}
                className="shrink-0"
              >
                Switch network
              </Button>
            </div>
          ) : null}

          <div className="relative overflow-hidden rounded-2xl bg-pine-950 p-5 text-white">
            <div
              className="pointer-events-none absolute inset-0 bg-grid-fine opacity-60"
              aria-hidden="true"
            />
            <div className="relative flex items-start justify-between gap-3">
              <div>
                <p className="type-eyebrow text-white/40">
                  tUSD8 balance
                </p>
                <div className="mt-2 flex items-baseline gap-1.5">
                  {isBalanceLoading ? (
                    <Skeleton className="h-8 w-28 bg-white/10" />
                  ) : (
                    <span className="font-display text-[2rem] font-bold leading-none tracking-[-0.03em]">
                      {wallet.balanceStatus === 'error'
                        ? 'Unavailable'
                        : formatTokenAmount(wallet.balance, {
                            maximumFractionDigits:
                              Number(wallet.balance) > 0 &&
                              Number(wallet.balance) < 0.01
                                ? 6
                                : 2,
                          })}
                    </span>
                  )}
                  {wallet.balanceStatus !== 'error' ? (
                    <span className="text-xs font-medium text-white/40">
                      {appConfig.token.symbol}
                    </span>
                  ) : null}
                </div>
                <p className="mt-2 text-[0.66rem] text-white/35">
                  Read live from {appConfig.chain.name}
                </p>
              </div>
              <button
                type="button"
                onClick={handleRefreshBalance}
                disabled={refreshing}
                className="grid size-8 place-items-center rounded-lg border border-white/10 bg-white/5 text-white/55 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
                aria-label="Refresh token balances"
              >
                <RefreshCw
                  className={cn('size-3.5', refreshing && 'animate-spin')}
                  aria-hidden="true"
                />
              </button>
            </div>
            {wallet.balanceStatus === 'error' ? (
              <p className="relative mt-2 text-[0.66rem] leading-relaxed text-lime-300/80">
                The tUSD8 balance read failed. Check the RPC connection and try
                again.
              </p>
            ) : null}

            <div className="relative mt-4 flex items-center justify-between gap-3 border-t border-white/10 pt-3">
              <span className="type-eyebrow text-white/40">
                tQDAY gas balance
              </span>
              <span className="font-mono text-sm font-semibold text-white/80">
                {isNativeBalanceLoading ? (
                  <Skeleton className="inline-block h-4 w-20 bg-white/10" />
                ) : wallet.nativeBalanceStatus === 'error' ? (
                  'Unavailable'
                ) : (
                  `${formatTokenAmount(wallet.nativeBalance, {
                    maximumFractionDigits: 4,
                  })} ${appConfig.chain.nativeCurrency.symbol}`
                )}
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-line bg-surface-raised p-4">
            <p className="mb-1 type-eyebrow text-faint">
              Connection
            </p>
            <NetworkFact label="Wallet" value={wallet.walletLabel} />
            <NetworkFact
              label="Connected network"
              value={
                wallet.connectedChainName ||
                `Chain ${wallet.chainId ?? 'unknown'}`
              }
            />
            <NetworkFact
              label="Chain ID"
              value={String(wallet.chainId ?? 'unknown')}
            />
            <NetworkFact
              label="Required network"
              value={appConfig.chain.name}
            />
            <NetworkFact
              label="Token"
              value={`${appConfig.token.symbol} · ${shortenAddress(appConfig.token.address, 6, 4)}`}
              copyValue={appConfig.token.address}
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <a
              href={explorerAddressUrl(wallet.address)}
              target="_blank"
              rel="noreferrer"
              className={buttonStyles({ variant: 'outline', size: 'sm' })}
            >
              View on explorer
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </a>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                wallet.disconnect()
                onClose()
              }}
              className="text-danger-600 hover:bg-danger-50 hover:text-danger-600"
            >
              <LogOut className="size-3.5" aria-hidden="true" />
              Disconnect
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {wallet.status === 'connecting' ? (
            <div
              className="flex items-start gap-3 rounded-2xl border border-brand-100 bg-mint p-4"
              role="status"
              aria-live="polite"
            >
              <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full border border-brand-100 bg-surface">
                <RefreshCw
                  className="size-4 animate-spin text-brand-600"
                  aria-hidden="true"
                />
              </span>
              <div>
                <p className="text-sm font-semibold text-ink">
                  Waiting for your wallet
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  Approve the connection request in {wallet.walletLabel}. If
                  your wallet is on another network, you will also be asked to
                  add or switch to {appConfig.chain.name}.
                </p>
              </div>
            </div>
          ) : null}

          <div className="rounded-2xl border border-line bg-surface-raised p-4">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-mint text-brand-700">
                <Wallet className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-ink">
                  {wallet.walletLabel}
                </p>
                <p className="text-xs text-muted">
                  {wallet.isMetaMask
                    ? 'MetaMask detected in this browser'
                    : 'MetaMask or any EVM-compatible provider'}
                </p>
              </div>
            </div>
            <Button
              fullWidth
              className="mt-4"
              onClick={handleConnect}
              loading={wallet.status === 'connecting'}
            >
              <Wallet className="size-4" aria-hidden="true" />
              Connect wallet
            </Button>
            <p className="mt-3 flex items-start gap-1.5 text-[0.68rem] leading-relaxed text-muted">
              <Check
                className="mt-0.5 size-3 shrink-0 text-brand-600"
                aria-hidden="true"
              />
              You will be prompted to add or switch to {appConfig.chain.name} if
              your wallet is on another network.
            </p>
          </div>

          <div className="rounded-2xl border border-line bg-surface-raised p-4">
            <p className="mb-1 type-eyebrow text-faint">
              Expected network
            </p>
            <NetworkFact label="Network" value={appConfig.chain.name} />
            <NetworkFact
              label="Chain ID"
              value={String(appConfig.chain.id)}
              copyValue={String(appConfig.chain.id)}
            />
            <NetworkFact label="Settlement" value={appConfig.token.symbol} />
            <NetworkFact
              label="Gas token"
              value={appConfig.chain.nativeCurrency.symbol}
            />
          </div>
        </div>
      )}
    </Modal>
  )
}

export default WalletModal
