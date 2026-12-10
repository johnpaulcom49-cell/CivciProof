import {
  CirclePlus,
  Compass,
  HandCoins,
  LayoutDashboard,
  ReceiptText,
  Settings2,
  ShieldCheck,
  Undo2,
} from 'lucide-react'

export const navigationGroups = [
  {
    label: 'Workspace',
    items: [
      {
        label: 'Overview',
        to: '/',
        icon: LayoutDashboard,
        end: true,
        description: 'Community overview and live testnet status',
      },
      {
        label: 'Discover Projects',
        to: '/projects',
        icon: Compass,
        description: 'Browse community infrastructure proposals',
      },
    ],
  },
  {
    label: 'Participate',
    items: [
      {
        label: 'Create Project',
        to: '/create-project',
        icon: CirclePlus,
        protected: true,
        description: 'Prepare a project and define its verification plan',
      },
      {
        label: 'My Contributions',
        to: '/contributions',
        icon: HandCoins,
        protected: true,
        description: 'Track tUSD8 contributions made from your wallet',
      },
      {
        label: 'Verification Center',
        to: '/verification',
        icon: ShieldCheck,
        protected: true,
        description: 'Review evidence, disputes and project milestones',
      },
      {
        label: 'Refund Center',
        to: '/refunds',
        icon: Undo2,
        protected: true,
        description: 'Claim refunds from refundable escrow projects',
      },
    ],
  },
  {
    label: 'Records',
    items: [
      {
        label: 'Transaction History',
        to: '/transactions',
        icon: ReceiptText,
        protected: true,
        description: 'Real on-chain activity for your connected wallet',
      },
      {
        label: 'Settings',
        to: '/settings',
        icon: Settings2,
        description: 'Network configuration and wallet preferences',
      },
    ],
  },
]

export const flatNavigation = navigationGroups.flatMap((group) => group.items)

export function getPageMeta(pathname) {
  if (pathname.startsWith('/projects/')) {
    return {
      label: 'Project Details',
      description: 'Project overview, funding and verification state',
    }
  }

  const match = flatNavigation.find((item) =>
    item.end ? pathname === item.to : pathname.startsWith(item.to),
  )

  return (
    match || {
      label: 'Page',
      description: 'CivicProof workspace',
    }
  )
}
