import { useState } from 'react'
import {
  BadgeCheck,
  Bell,
  FileCheck2,
  HandCoins,
} from 'lucide-react'
import { Badge } from '@/components/common/Badge'
import { Dropdown } from '@/components/common/Dropdown'
import { demoNotifications } from '@/data/demoProjects'
import { cn } from '@/utils/cn'

const notificationStyles = {
  contribution: {
    icon: HandCoins,
    iconClass: 'bg-mint text-brand-700',
  },
  verification: {
    icon: FileCheck2,
    iconClass: 'bg-info-50 text-info-600',
  },
  completed: {
    icon: BadgeCheck,
    iconClass: 'bg-success-50 text-success-600',
  },
}

export function NotificationMenu() {
  const [notifications, setNotifications] = useState(() =>
    demoNotifications.map((notification) => ({ ...notification })),
  )
  const unread = notifications.filter((notification) => notification.unread).length

  const markRead = (id) => {
    setNotifications((current) =>
      current.map((notification) =>
        notification.id === id
          ? { ...notification, unread: false }
          : notification,
      ),
    )
  }

  const markAllRead = () => {
    setNotifications((current) =>
      current.map((notification) => ({ ...notification, unread: false })),
    )
  }

  return (
    <Dropdown
      align="end"
      ariaLabel="Notifications"
      panelClassName="w-[21rem] max-w-[calc(100vw-2rem)] p-0"
      trigger={({ open, toggle, panelId }) => (
        <button
          type="button"
          onClick={toggle}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={panelId}
          aria-label={
            unread
              ? `Notifications, ${unread} unread`
              : 'Notifications, none unread'
          }
          className={cn(
            'relative grid size-9 place-items-center rounded-xl border bg-surface text-ink-soft shadow-sm transition',
            open
              ? 'border-brand-300 bg-surface'
              : 'border-line hover:border-brand-200 hover:bg-surface-raised',
          )}
        >
          <Bell className="size-4" aria-hidden="true" />
          {unread ? (
            <span className="absolute -right-1 -top-1 grid min-w-4 place-items-center rounded-full bg-brand-700 px-1 text-[0.55rem] font-bold leading-4 text-white ring-2 ring-canvas">
              {unread}
            </span>
          ) : null}
        </button>
      )}
    >
      <div className="flex items-center justify-between gap-3 border-b border-line px-3.5 py-3">
        <div className="flex items-center gap-2">
          <p className="text-sm font-semibold text-ink">Notifications</p>
          <Badge variant="lime" size="xs">
            Demo
          </Badge>
        </div>
        {unread ? (
          <button
            type="button"
            onClick={markAllRead}
            className="text-[0.65rem] font-semibold text-brand-700 transition hover:text-brand-800"
          >
            Mark all read
          </button>
        ) : (
          <span className="text-[0.62rem] text-faint">All caught up</span>
        )}
      </div>

      {notifications.length ? (
        <ul className="max-h-[22rem] overflow-y-auto">
          {notifications.map((notification) => {
            const style =
              notificationStyles[notification.type] ||
              notificationStyles.contribution
            const Icon = style.icon
            return (
              <li
                key={notification.id}
                className="border-b border-line last:border-b-0"
              >
                <button
                  type="button"
                  onClick={() => markRead(notification.id)}
                  className={cn(
                    'flex w-full gap-3 px-3.5 py-3 text-left transition hover:bg-surface-raised',
                    notification.unread && 'bg-mint/35',
                  )}
                >
                  <span
                    className={cn(
                      'mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg',
                      style.iconClass,
                    )}
                  >
                    <Icon className="size-3.5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-xs font-semibold text-ink">
                        {notification.title}
                      </span>
                      {notification.unread ? (
                        <span
                          className="size-1.5 shrink-0 rounded-full bg-brand-600"
                          aria-label="Unread"
                        />
                      ) : null}
                    </span>
                    <span className="mt-0.5 block text-[0.68rem] leading-relaxed text-muted">
                      {notification.description}
                    </span>
                    <span className="mt-1 block text-[0.6rem] text-faint">
                      {notification.time}
                    </span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      ) : (
        <div className="px-4 py-8 text-center">
          <p className="text-xs font-semibold text-ink">No notifications</p>
          <p className="mt-1 text-[0.65rem] leading-relaxed text-muted">
            You're all caught up in this preview workspace.
          </p>
        </div>
      )}

      <div className="flex items-center justify-between gap-3 border-t border-line bg-surface-raised px-3.5 py-2.5">
        <p className="text-[0.6rem] leading-relaxed text-faint">
          Sample notifications for interface preview. No live alerts are being
          delivered.
        </p>
        {notifications.length ? (
          <button
            type="button"
            onClick={() => setNotifications([])}
            className="shrink-0 text-[0.62rem] font-semibold text-faint transition hover:text-danger-600"
          >
            Clear
          </button>
        ) : null}
      </div>
    </Dropdown>
  )
}

export default NotificationMenu
