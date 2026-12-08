import { Link } from 'react-router-dom'
import { ChevronRight, Menu } from 'lucide-react'
import appConfig from '@/config/env'
import { getPageMeta } from '@/config/navigation'
import { useNetwork } from '@/context/NetworkContext'
import { WalletButton } from '@/components/wallet/WalletButton'
import { cn } from '@/utils/cn'
import { useLocation } from 'react-router-dom'

export function Topbar({ onOpenSidebar }) {
  const { pathname } = useLocation()
  const meta = getPageMeta(pathname)
  const network = useNetwork()

  const isLive = network.status === 'ready'
  const isLoading = network.status === 'loading'

  return (
    <header className="sticky top-0 z-30 border-b border-line/80 bg-canvas/85 backdrop-blur-xl">
      <div className="flex h-[70px] items-center gap-3 px-4 sm:px-6 lg:px-9">
        <button
          type="button"
          onClick={onOpenSidebar}
          className="grid size-9 place-items-center rounded-xl border border-line bg-surface text-ink-soft shadow-sm transition hover:bg-surface-muted lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="size-4.5" aria-hidden="true" />
        </button>

        <div className="hidden items-center gap-2 text-[0.72rem] md:flex">
          <Link
            to="/"
            className="font-medium text-muted transition hover:text-ink"
          >
            CivicProof
          </Link>
          <ChevronRight className="size-3 text-faint" aria-hidden="true" />
          <span className="font-semibold text-ink-soft">{meta.label}</span>
        </div>

        <p className="truncate font-display text-lg font-semibold tracking-[-0.02em] text-ink md:hidden">
          {meta.label}
        </p>

        <div className="ml-auto flex items-center gap-2">
          <Link
            to="/settings"
            className="hidden h-9 items-center gap-2 rounded-full border border-line bg-surface/80 px-3 text-[0.7rem] font-medium text-ink-soft shadow-sm transition hover:border-brand-200 hover:bg-surface sm:flex"
            aria-label={`${appConfig.chain.name} network${isLive ? ' — live' : ''}`}
          >
            <span className="relative flex size-2" aria-hidden="true">
              {isLive ? (
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand-400 opacity-60" />
              ) : null}
              <span
                className={cn(
                  'relative inline-flex size-2 rounded-full',
                  isLive
                    ? 'bg-brand-500'
                    : isLoading
                      ? 'bg-gold-400'
                      : 'bg-danger-500',
                )}
              />
            </span>
            <span className="hidden lg:inline">{appConfig.chain.shortName}</span>
            <span className="lg:hidden">QDay</span>
            <span className="rounded-full bg-brand-50 px-1.5 py-0.5 text-[0.53rem] font-bold uppercase tracking-[0.12em] text-brand-700">
              Testnet
            </span>
          </Link>

          <WalletButton />
        </div>
      </div>
    </header>
  )
}

export default Topbar
