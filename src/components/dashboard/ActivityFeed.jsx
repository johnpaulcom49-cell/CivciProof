import {
  BadgeCheck,
  FileCheck2,
  HandCoins,
  Sparkles,
} from 'lucide-react'
import { Badge } from '@/components/common/Badge'
import { demoActivity } from '@/data/demoProjects'
import { cn } from '@/utils/cn'

const typeStyles = {
  contribution: {
    icon: HandCoins,
    iconClass: 'bg-mint text-brand-700',
  },
  evidence: {
    icon: FileCheck2,
    iconClass: 'bg-info-50 text-info-600',
  },
  completed: {
    icon: BadgeCheck,
    iconClass: 'bg-success-50 text-success-600',
  },
  published: {
    icon: Sparkles,
    iconClass: 'bg-lime-100 text-lime-600',
  },
}

export function ActivityFeed({ className }) {
  return (
    <section
      className={cn(
        'flex flex-col rounded-3xl border border-line bg-surface p-5 shadow-soft sm:p-6',
        className,
      )}
      aria-labelledby="community-activity-heading"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <p className="type-eyebrow text-faint">Community pulse</p>
            <Badge variant="lime" size="xs">
              Demo
            </Badge>
          </div>
          <h2
            id="community-activity-heading"
            className="mt-1.5 font-display text-xl font-bold tracking-[-0.03em] text-ink"
          >
            Community activity
          </h2>
        </div>
        <span className="relative mt-1 flex size-2.5" aria-hidden="true">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand-400 opacity-50" />
          <span className="relative inline-flex size-2.5 rounded-full bg-brand-500" />
        </span>
      </div>

      <ol className="mt-5 flex-1 space-y-0">
        {demoActivity.map((activity, index) => {
          const style = typeStyles[activity.type] || typeStyles.published
          const Icon = style.icon
          return (
            <li key={activity.id} className="relative flex gap-3 pb-4 last:pb-0">
              {index < demoActivity.length - 1 ? (
                <span
                  className="absolute left-[15px] top-8 h-[calc(100%-1.5rem)] w-px bg-line"
                  aria-hidden="true"
                />
              ) : null}
              <span
                className={cn(
                  'relative z-10 grid size-8 shrink-0 place-items-center rounded-lg',
                  style.iconClass,
                )}
              >
                <Icon className="size-3.5" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1 pt-0.5">
                <p className="text-xs leading-relaxed text-ink-soft">
                  <span className="font-semibold text-ink">{activity.actor}</span>{' '}
                  {activity.text}
                </p>
                <p className="mt-0.5 text-[0.62rem] text-faint">{activity.time}</p>
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

export default ActivityFeed
