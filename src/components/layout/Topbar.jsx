import { Link, useLocation } from 'react-router-dom'
import {
  ArrowUpRight,
  ChevronDown,
  ChevronRight,
  Droplets,
  Menu,
  Settings2,
} from 'lucide-react'
import appConfig from '@/config/env'
import { getPageMeta } from '@/config/navigation'
import { Badge } from '@/components/common/Badge'
import { Dropdown, DropdownItem } from '@/components/common/Dropdown'
import { MobileProjectSearch, ProjectSearch } from '@/components/layout/ProjectSearch'
import { NotificationMenu } from '@/components/layout/NotificationMenu'
import { ProfileMenu } from '@/components/layout/ProfileMenu'
import { useNetwork } from '@/context/NetworkContext'
import { WalletButton } from '@/components/wallet/WalletButton'
import { formatInteger } from '@/utils/format'
import { cn } from '@/utils/cn'

export function Topbar({ onOpenSidebar }) {
  const { pathname } = useLocation()
  const meta = getPageMeta(pathname)
  const network = useNetwork()

  const isLive = network.status === 'ready'
  const isLoading = network.status === 'loading'
  const blockNumber = network.snapshot?.blockNumber

  return (
    <header className="sticky top-0 z-30 border-b border-line/80 bg-canvas/85 backdrop-blur-xl">
      <div className="flex h-[70px] items-center gap-2 px-3 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onOpenSidebar}
          className="grid size-9 shrink-0 place-items-center rounded-xl border border-line bg-surface text-ink-soft shadow-sm transition hover:bg-surface-muted lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="size-4.5" aria-hidden="true" />
        </button>

        <div className="hidden min-w-0 items-center gap-2 text-[0.72rem] md:flex">
          <Link
            to="/"
            className="shrink-0 font-medium text-muted transition hover:text-ink"
          >
            CivicProof
          </Link>
          <ChevronRight className="size-3 shrink-0 text-faint" aria-hidden="true" />
          <span className="truncate font-semibold text-ink-soft">
            {meta.label}
          </span>
        </div>

        <p className="min-w-0 truncate font-display text-base font-bold tracking-[-0.03em] text-ink md:hidden">
          {meta.label}
        </p>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <ProjectSearch className="mr-1 hidden lg:block" />

          <MobileProjectSearch />

          <Dropdown
            align="end"
            ariaLabel="Network menu"
            className="hidden xl:block"
            panelClassName="w-[19.5rem]"
            trigger={({ open, toggle, panelId }) => (
              <button
                type="button"
                onClick={toggle}
                aria-haspopup="menu"
                aria-expanded={open}
                aria-controls={panelId}
                aria-label={`${appConfig.chain.name} network${
                  isLive ? ' — live' : ''
                }`}
                className={cn(
                  'flex h-9 items-center gap-2 rounded-full border bg-surface/80 px-3 text-[0.7rem] font-medium text-ink-soft shadow-sm transition',
                  open
                    ? 'border-brand-300 bg-surface text-ink'
                    : 'border-line hover:border-brand-200 hover:bg-surface',
                )}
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
                          ? 'bg-warning-500'
                          : 'bg-danger-500',
                    )}
                  />
                </span>
                <span>{appConfig.chain.shortName}</span>
                <Badge
                  variant="brand"
                  size="xs"
                  className="border-brand-100 bg-mint tracking-[0.1em]"
                >
                  Testnet
                </Badge>
                <ChevronDown
                  className={cn(
                    'size-3 text-faint transition-transform duration-200',
                    open && 'rotate-180',
                  )}
                  aria-hidden="true"
                />
              </button>
            )}
          >
            <div className="rounded-xl border border-brand-100/70 bg-mint/70 p-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="type-eyebrow text-brand-700">CivicProof network</p>
                  <p className="mt-1 font-display text-sm font-bold tracking-[-0.02em] text-pine-900">
                    {appConfig.chain.name}
                  </p>
                </div>
                <Badge
                  variant={
                    isLive ? 'success' : isLoading ? 'warning' : 'danger'
                  }
                  size="sm"
                  dot
                >
                  {isLive ? 'Live' : isLoading ? 'Syncing' : 'Offline'}
                </Badge>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 border-t border-brand-100/80 pt-3">
                <div>
                  <p className="text-[0.58rem] font-semibold uppercase tracking-[0.14em] text-faint">
                    Chain ID
                  </p>
                  <p className="mt-0.5 font-mono text-[0.7rem] font-medium text-ink-soft">
                    {appConfig.chain.id}
                  </p>
                </div>
                <div>
                  <p className="text-[0.58rem] font-semibold uppercase tracking-[0.14em] text-faint">
                    Latest block
                  </p>
                  <p className="mt-0.5 font-mono text-[0.7rem] font-medium text-ink-soft">
                    {blockNumber ? formatInteger(blockNumber) : 'Reading…'}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-1.5">
              <DropdownItem to="/settings" icon={Settings2}>
                Network settings
              </DropdownItem>
              <DropdownItem
                href={appConfig.chain.explorerUrl}
                icon={ArrowUpRight}
                target="_blank"
                rel="noreferrer"
              >
                Open block explorer
              </DropdownItem>
              <DropdownItem
                href={appConfig.links.faucet}
                icon={Droplets}
                target="_blank"
                rel="noreferrer"
              >
                Get testnet tokens
              </DropdownItem>
            </div>
          </Dropdown>

          <NotificationMenu />

          <div className="hidden sm:block">
            <WalletButton />
          </div>

          <ProfileMenu />
        </div>
      </div>
    </header>
  )
}

export default Topbar
