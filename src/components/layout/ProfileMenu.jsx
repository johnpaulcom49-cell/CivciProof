import { useState } from 'react'
import {
  ChevronDown,
  Compass,
  HandCoins,
  LogOut,
  ReceiptText,
  Settings2,
  Undo2,
  Wallet,
} from 'lucide-react'
import { Dropdown, DropdownItem, DropdownSeparator } from '@/components/common/Dropdown'
import { WalletModal } from '@/components/wallet/WalletModal'
import { useWallet } from '@/context/WalletContext'
import appConfig from '@/config/env'
import { shortenAddress } from '@/utils/format'
import { cn } from '@/utils/cn'

export function ProfileMenu() {
  const wallet = useWallet()
  const [walletModalOpen, setWalletModalOpen] = useState(false)
  const connected = wallet.isConnected
  const displayName = connected ? 'My account' : 'Guest explorer'
  const subtitle = connected
    ? `${shortenAddress(wallet.address, 6, 4)}${
        wallet.isCorrectNetwork ? '' : ' · wrong network'
      }`
    : 'No wallet connected'

  return (
    <>
      <Dropdown
        align="end"
        ariaLabel="Profile menu"
        panelClassName="w-[18rem] p-0"
        trigger={({ open, toggle, panelId }) => (
          <button
            type="button"
            onClick={toggle}
            aria-haspopup="menu"
            aria-expanded={open}
            aria-controls={panelId}
            aria-label="Open profile menu"
            className={cn(
              'flex h-9 items-center gap-2 rounded-full border bg-surface pl-1 pr-2 shadow-sm transition',
              open
                ? 'border-brand-300'
                : 'border-line hover:border-brand-200 hover:bg-surface-raised',
            )}
          >
            <span className="relative grid size-7 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-700 via-brand-600 to-lime-500 font-display text-[0.6rem] font-bold text-white">
              {connected ? (
                wallet.address.slice(2, 4).toUpperCase()
              ) : (
                <Wallet className="size-3.5" aria-hidden="true" />
              )}
              <span
                className={cn(
                  'absolute -bottom-0.5 -right-0.5 size-2 rounded-full ring-2 ring-surface',
                  connected
                    ? wallet.isCorrectNetwork
                      ? 'bg-brand-500'
                      : 'bg-warning-500'
                    : 'bg-faint',
                )}
                aria-hidden="true"
              />
            </span>
            <span className="hidden min-w-0 text-left xl:block">
              <span className="block max-w-[8rem] truncate text-[0.68rem] font-semibold leading-tight text-ink">
                {displayName}
              </span>
              <span className="block text-[0.55rem] leading-tight text-faint">
                {connected ? 'Wallet' : 'Profile'}
              </span>
            </span>
            <ChevronDown
              className={cn(
                'size-3 shrink-0 text-faint transition-transform duration-200',
                open && 'rotate-180',
              )}
              aria-hidden="true"
            />
          </button>
        )}
      >
        <div className="flex items-center gap-3 border-b border-line px-3.5 py-3.5">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-700 via-brand-600 to-lime-500 font-display text-xs font-bold text-white">
            {connected ? (
              wallet.address.slice(2, 4).toUpperCase()
            ) : (
              <Wallet className="size-4" aria-hidden="true" />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-ink">
              {displayName}
            </p>
            <p className="mt-0.5 truncate text-[0.62rem] text-muted">
              {subtitle}
            </p>
            <p className="mt-0.5 text-[0.58rem] text-faint">
              {appConfig.chain.name}
            </p>
          </div>
        </div>

        <div className="p-1.5">
          <DropdownItem to="/contributions" icon={HandCoins}>
            My contributions
          </DropdownItem>
          <DropdownItem to="/refunds" icon={Undo2}>
            Refund centre
          </DropdownItem>
          <DropdownItem to="/transactions" icon={ReceiptText}>
            Transaction history
          </DropdownItem>
          <DropdownItem to="/projects" icon={Compass}>
            Explore projects
          </DropdownItem>
          <DropdownItem to="/settings" icon={Settings2}>
            Settings
          </DropdownItem>
          <DropdownSeparator />
          <DropdownItem
            icon={Wallet}
            onClick={() => setWalletModalOpen(true)}
          >
            {connected ? 'Manage wallet' : 'Connect a wallet'}
          </DropdownItem>
          {connected ? (
            <DropdownItem
              icon={LogOut}
              tone="danger"
              onClick={() => wallet.disconnect()}
            >
              Disconnect
            </DropdownItem>
          ) : null}
        </div>

        <p className="border-t border-line bg-surface-raised px-3.5 py-2.5 text-[0.6rem] leading-relaxed text-faint">
          Wallet actions use your connected EVM provider. CivicProof never asks
          for a private key or seed phrase.
        </p>
      </Dropdown>

      <WalletModal
        open={walletModalOpen}
        onClose={() => setWalletModalOpen(false)}
      />
    </>
  )
}

export default ProfileMenu
