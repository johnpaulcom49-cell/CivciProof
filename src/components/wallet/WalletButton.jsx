import { useState } from 'react'
import { ChevronDown, Wallet } from 'lucide-react'
import { Button } from '@/components/common/Button'
import { WalletModal } from '@/components/wallet/WalletModal'
import { useWallet } from '@/context/WalletContext'
import { shortenAddress } from '@/utils/format'
import { cn } from '@/utils/cn'

export function WalletButton({ className }) {
  const wallet = useWallet()
  const [open, setOpen] = useState(false)

  const label = wallet.isConnected
    ? wallet.isCorrectNetwork
      ? shortenAddress(wallet.address, 5, 4)
      : 'Switch network'
    : wallet.status === 'connecting'
      ? 'Connecting'
      : 'Connect wallet'

  return (
    <>
      <Button
        variant={wallet.isConnected ? 'outline' : 'secondary'}
        size="sm"
        onClick={() => setOpen(true)}
        className={cn('h-9 gap-2 pl-3 pr-2.5', className)}
        aria-haspopup="dialog"
        aria-expanded={open}
        // Only override the accessible name when the visible label is a
        // truncated address; "Switch network" / "Connect wallet" already
        // describe their action.
        aria-label={
          wallet.isConnected && wallet.isCorrectNetwork
            ? `Manage wallet ${wallet.address}`
            : undefined
        }
      >
        <span className="relative flex size-4 items-center justify-center">
          <Wallet className="size-3.5" aria-hidden="true" />
          {wallet.isConnected ? (
            <span
              className={cn(
                'absolute -right-1 -top-0.5 size-1.5 rounded-full ring-2 ring-surface',
                wallet.isCorrectNetwork ? 'bg-brand-500' : 'bg-lime-400',
              )}
              aria-hidden="true"
            />
          ) : null}
        </span>
        <span className="max-w-[9rem] truncate">{label}</span>
        {wallet.isConnected ? (
          <ChevronDown className="size-3 text-faint" aria-hidden="true" />
        ) : null}
      </Button>
      <WalletModal open={open} onClose={() => setOpen(false)} />
    </>
  )
}

export default WalletButton
