import { Link } from 'react-router-dom'
import {
  ArrowUpRight,
  Compass,
  HandCoins,
  Plus,
} from 'lucide-react'
import { cn } from '@/utils/cn'

const actions = [
  {
    title: 'Create a Project',
    description: 'Publish a community repair with a clear funding target.',
    to: '/create-project',
    icon: Plus,
    tone: 'dark',
  },
  {
    title: 'Explore Projects',
    description: 'Browse sample infrastructure proposals across four regions.',
    to: '/projects',
    icon: Compass,
    tone: 'mint',
  },
  {
    title: 'View Contributions',
    description: 'Track the sample contributions linked to this workspace.',
    to: '/contributions',
    icon: HandCoins,
    tone: 'plain',
  },
]

const toneStyles = {
  dark: 'bg-pine-950 text-white shadow-panel hover:bg-pine-900',
  mint: 'border border-brand-100 bg-mint text-pine-900 hover:border-brand-200 hover:bg-brand-100',
  plain:
    'border border-line bg-surface text-ink shadow-soft hover:border-brand-200 hover:bg-surface-raised hover:shadow-lift',
}

export function QuickActions({ className }) {
  return (
    <div className={cn('grid gap-3 sm:grid-cols-3', className)}>
      {actions.map((action) => {
        const Icon = action.icon
        const isDark = action.tone === 'dark'
        return (
          <Link
            key={action.title}
            to={action.to}
            className={cn(
              'group flex items-center gap-3.5 rounded-2xl p-4 transition-[transform,background-color,border-color,box-shadow] duration-300 hover:-translate-y-0.5',
              toneStyles[action.tone],
            )}
          >
            <span
              className={cn(
                'grid size-10 shrink-0 place-items-center rounded-xl transition-colors',
                isDark
                  ? 'bg-white/8 text-lime-300'
                  : 'bg-white text-brand-700 shadow-sm',
              )}
            >
              <Icon className="size-[1.1rem]" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">{action.title}</span>
              <span
                className={cn(
                  'mt-0.5 block text-[0.68rem] leading-relaxed',
                  isDark ? 'text-white/45' : 'text-muted',
                )}
              >
                {action.description}
              </span>
            </span>
            <ArrowUpRight
              className={cn(
                'size-4 shrink-0 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5',
                isDark ? 'text-white/40' : 'text-faint',
              )}
              aria-hidden="true"
            />
          </Link>
        )
      })}
    </div>
  )
}

export default QuickActions
