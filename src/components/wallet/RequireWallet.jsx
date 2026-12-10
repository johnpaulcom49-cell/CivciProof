import { useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  ExternalLink,
  LockKeyhole,
  Wallet,
} from 'lucide-react'
import appConfig from '@/config/env'
import { getPageMeta } from '@/config/navigation'
import { Button, buttonStyles } from '@/components/common/Button'
import { PageContainer } from '@/components/layout/PageContainer'
import { useWallet } from '@/context/WalletContext'

export function RequireWallet() {
  const wallet = useWallet()
  const { pathname } = useLocation()
  const meta = getPageMeta(pathname)
  const [switching, setSwitching] = useState(false)

  const handleSwitch = async () => {
    setSwitching(true)
    await wallet.switchNetwork()
    setSwitching(false)
  }

  if (wallet.status === 'detecting') {
    return (
      <PageContainer>
        <div className="grid min-h-[50vh] place-items-center">
          <div className="text-center">
            <span className="mx-auto mb-4 block size-10 animate-pulse rounded-full border border-brand-100 bg-brand-50" />
            <p className="text-sm font-medium text-ink">
              Checking wallet connection
            </p>
            <p className="mt-1 text-xs text-muted">
              This usually takes a moment.
            </p>
          </div>
        </div>
      </PageContainer>
    )
  }

  if (!wallet.isConnected) {
    return (
      <PageContainer>
        <div className="mx-auto max-w-2xl py-6 sm:py-12">
          <div className="overflow-hidden rounded-3xl border border-line bg-surface shadow-lift">
            <div className="relative overflow-hidden bg-pine-950 px-6 py-8 text-center text-white sm:px-10">
              <div
                className="absolute inset-0 bg-grid-fine opacity-60"
                aria-hidden="true"
              />
              <div
                className="absolute inset-0 bg-[radial-gradient(60%_80%_at_50%_0%,rgba(22,149,112,0.25),transparent_65%)]"
                aria-hidden="true"
              />
              <div className="relative">
                <span className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl border border-white/10 bg-white/8 text-lime-300">
                  <LockKeyhole className="size-6" aria-hidden="true" />
                </span>
                <p className="type-eyebrow text-white/40">
                  Wallet-gated route
                </p>
                <h1 className="type-section-title mt-2 text-white">
                  Connect to open {meta.label.toLowerCase()}
                </h1>
                <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-white/55">
                  This area is protected because it depends on your wallet
                  address and on-chain permissions. CivicProof never asks for a
                  seed phrase or private key.
                </p>
              </div>
            </div>

            <div className="p-6 sm:p-8">
              {!wallet.isWalletAvailable ? (
                <div className="flex gap-3 rounded-2xl border border-warning-100 bg-warning-50 p-4">
                  <AlertTriangle
                    className="mt-0.5 size-5 shrink-0 text-warning-500"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      No EVM wallet detected
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-muted">
                      Install MetaMask or another EVM-compatible wallet, then
                      refresh CivicProof.
                    </p>
                    <a
                      href="https://metamask.io/download/"
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:text-brand-600"
                    >
                      Get MetaMask
                      <ExternalLink className="size-3" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              ) : (
                <>
                  <Button
                    fullWidth
                    size="lg"
                    onClick={wallet.connect}
                    loading={wallet.status === 'connecting'}
                  >
                    <Wallet className="size-4" aria-hidden="true" />
                    Connect wallet
                  </Button>
                  <p className="mt-3 text-center text-[0.68rem] leading-relaxed text-muted">
                    Expected network: {appConfig.chain.name} (chain{' '}
                    {appConfig.chain.id}). You can switch networks after
                    connecting.
                  </p>
                </>
              )}

              <div className="mt-5 border-t border-line pt-5">
                <Link
                  to="/"
                  className={buttonStyles({
                    variant: 'ghost',
                    size: 'sm',
                    fullWidth: true,
                  })}
                >
                  <ArrowLeft className="size-3.5" aria-hidden="true" />
                  Back to dashboard
                </Link>
              </div>
            </div>
          </div>
        </div>
      </PageContainer>
    )
  }

  if (!wallet.isCorrectNetwork) {
    return (
      <PageContainer>
        <div className="mx-auto max-w-xl py-10">
          <div className="rounded-3xl border border-line bg-surface p-8 text-center shadow-lift">
            <span className="mx-auto mb-5 grid size-14 place-items-center rounded-2xl bg-warning-50 text-warning-500">
              <AlertTriangle className="size-6" aria-hidden="true" />
            </span>
            <h1 className="type-section-title text-ink">
              Switch to QDay Aevum
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Your wallet is connected to{' '}
              <span className="font-semibold text-ink">
                {wallet.connectedChainName || `chain ${wallet.chainId ?? 'unknown'}`}
              </span>
              . CivicProof only submits transactions on {appConfig.chain.name}{' '}
              (chain {appConfig.chain.id}).
            </p>
            <Button
              className="mt-6"
              onClick={handleSwitch}
              loading={switching}
            >
              Switch network
            </Button>
          </div>
        </div>
      </PageContainer>
    )
  }

  return <Outlet />
}

export default RequireWallet
