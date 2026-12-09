import { Link, NavLink } from 'react-router-dom'
import { ArrowUpRight, CircleDot, ShieldCheck, X } from 'lucide-react'
import appConfig from '@/config/env'
import { navigationGroups } from '@/config/navigation'
import { Logo } from '@/components/common/Logo'
import { useNetwork } from '@/context/NetworkContext'
import { cn } from '@/utils/cn'
import { formatInteger } from '@/utils/format'

export function Sidebar({ open, onClose }) {
  const network = useNetwork()
  const snapshot = network.snapshot

  const networkTone =
    network.status === 'ready'
      ? 'text-lime-300'
      : network.status === 'loading'
        ? 'text-lime-300'
        : 'text-danger-500'

  return (
    <aside
      className={cn(
        'sidebar-texture fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col border-r border-white/5 text-white transition-transform duration-300 ease-out lg:translate-x-0',
        open ? 'translate-x-0' : '-translate-x-full',
      )}
      aria-label="Primary navigation"
    >
      <div className="flex h-[76px] shrink-0 items-center justify-between px-5">
        <Link
          to="/"
          onClick={onClose}
          className="rounded-xl focus-visible:outline-offset-4"
          aria-label="CivicProof dashboard"
        >
          <Logo theme="light" size={38} subtitle />
        </Link>
        <button
          type="button"
          onClick={onClose}
          className="grid size-9 place-items-center rounded-xl text-white/55 transition hover:bg-white/10 hover:text-white lg:hidden"
          aria-label="Close navigation"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>

      <div className="px-4 pb-1">
        <div className="flex items-center gap-2.5 rounded-2xl border border-white/8 bg-white/[0.045] px-3 py-2.5">
          <span className="grid size-7 place-items-center rounded-lg bg-lime-400/12 text-lime-300">
            <ShieldCheck className="size-3.5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-[0.58rem] font-semibold uppercase tracking-[0.17em] text-white/35">
              Community workspace
            </p>
            <p className="truncate text-xs font-medium text-white/80">
              QDay Aevum · Testnet
            </p>
          </div>
          <span className="ml-auto size-1.5 shrink-0 rounded-full bg-lime-400 shadow-[0_0_10px_rgba(199,237,117,0.8)]" />
        </div>
      </div>

      <nav className="mt-4 flex-1 overflow-y-auto px-3 pb-4">
        {navigationGroups.map((group) => (
          <div key={group.label} className="mb-4">
            <p className="mb-1.5 px-3 text-[0.56rem] font-semibold uppercase tracking-[0.2em] text-white/28">
              {group.label}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon
                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      onClick={onClose}
                      className={({ isActive }) =>
                        cn(
                          'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[0.83rem] font-medium transition-colors',
                          isActive
                            ? 'bg-white/[0.075] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]'
                            : 'text-white/50 hover:bg-white/[0.045] hover:text-white/90',
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive ? (
                            <span className="absolute left-0 top-1/2 h-4 w-[2.5px] -translate-y-1/2 rounded-full bg-lime-400" />
                          ) : null}
                          <Icon
                            className={cn(
                              'size-[1.05rem] shrink-0 transition-colors',
                              isActive
                                ? 'text-lime-300'
                                : 'text-white/35 group-hover:text-white/65',
                            )}
                            aria-hidden="true"
                          />
                          <span className="truncate">{item.label}</span>
                          {item.protected ? (
                            <span
                              className="ml-auto size-1 rounded-full bg-lime-400/50"
                              title="Requires wallet connection"
                            />
                          ) : null}
                        </>
                      )}
                    </NavLink>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="mx-3 mb-3 rounded-2xl border border-white/8 bg-black/15 p-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[0.6rem] font-semibold uppercase tracking-[0.16em] text-white/35">
            Network pulse
          </span>
          <span
            className={cn(
              'flex items-center gap-1.5 text-[0.62rem] font-semibold',
              networkTone,
            )}
          >
            <CircleDot className="size-3 animate-pulse" aria-hidden="true" />
            {network.status === 'ready'
              ? 'Live'
              : network.status === 'loading'
                ? 'Syncing'
                : 'Offline'}
          </span>
        </div>
        <p className="mt-2 text-xs font-medium text-white/80">
          {appConfig.chain.shortName}
        </p>
        <div className="mt-1 flex items-center justify-between text-[0.66rem] text-white/35">
          <span>Chain {appConfig.chain.id}</span>
          <span>
            {snapshot ? `Block ${formatInteger(snapshot.blockNumber)}` : '—'}
          </span>
        </div>
        <a
          href={appConfig.chain.explorerUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-3 flex items-center justify-between rounded-lg border border-white/8 bg-white/[0.03] px-2.5 py-1.5 text-[0.68rem] font-medium text-white/55 transition hover:bg-white/[0.07] hover:text-white"
        >
          Open explorer
          <ArrowUpRight className="size-3" aria-hidden="true" />
        </a>
      </div>

      <div className="px-5 pb-5 text-[0.56rem] font-medium uppercase tracking-[0.16em] text-white/22">
        CivicProof preview · v0.1.0
      </div>
    </aside>
  )
}

export default Sidebar
