import { useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import { Outlet, useLocation } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
import appConfig from '@/config/env'
import { getPageMeta } from '@/config/navigation'
import { Sidebar } from '@/components/layout/Sidebar'
import { Topbar } from '@/components/layout/Topbar'
import { PageTransition } from '@/components/motion/MotionPrimitives'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

function Footer() {
  return (
    <footer className="border-t border-line bg-canvas-deep/35">
      <div className="mx-auto flex w-full max-w-[1480px] flex-col gap-3 px-4 py-5 text-[0.67rem] text-faint sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-10">
        <p className="flex items-start gap-2 sm:items-center">
          <ShieldCheck
            className="mt-0.5 size-3.5 shrink-0 text-brand-600 sm:mt-0"
            aria-hidden="true"
          />
          <span>
            CivicProof is a testnet prototype. tUSD8 and tQDAY carry no real
            monetary value.
          </span>
        </p>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>
            Built on {appConfig.chain.name} · Chain {appConfig.chain.id}
          </span>
          <span className="hidden text-line-strong sm:inline">/</span>
          <a
            href={appConfig.chain.explorerUrl}
            target="_blank"
            rel="noreferrer"
            className="font-medium text-muted transition hover:text-ink"
          >
            Explorer
          </a>
          <a
            href={appConfig.links.qdayDocs}
            target="_blank"
            rel="noreferrer"
            className="font-medium text-muted transition hover:text-ink"
          >
            QDay docs
          </a>
        </p>
      </div>
    </footer>
  )
}

export function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { pathname } = useLocation()
  const meta = getPageMeta(pathname)
  const documentTitle =
    pathname === '/'
      ? `${appConfig.name} — ${appConfig.tagline}`
      : `${meta.label} — ${appConfig.name}`

  useDocumentTitle(documentTitle)

  return (
    <div className="min-h-screen lg:pl-[280px]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[120] focus:rounded-xl focus:bg-pine-950 focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>

      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {sidebarOpen ? (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-pine-950/55 backdrop-blur-[2px] lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close navigation overlay"
        />
      ) : null}

      <div className="flex min-h-screen flex-col">
        <Topbar onOpenSidebar={() => setSidebarOpen(true)} />
        <main id="main-content" className="flex-1">
          <AnimatePresence mode="wait" initial={false}>
            <PageTransition key={pathname}>
              <Outlet />
            </PageTransition>
          </AnimatePresence>
        </main>
        <Footer />
      </div>
    </div>
  )
}

export default AppLayout
