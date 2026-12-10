import { lazy, Suspense, useEffect } from 'react'
import { MotionConfig } from 'framer-motion'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import { ErrorBoundary } from '@/components/common/ErrorBoundary'
import { AppLayout } from '@/components/layout/AppLayout'
import { PageContainer } from '@/components/layout/PageContainer'
import { RequireWallet } from '@/components/wallet/RequireWallet'
import { NetworkProvider } from '@/context/NetworkContext'
import { NotificationProvider } from '@/context/NotificationContext'
import { WalletProvider } from '@/context/WalletContext'

const Dashboard = lazy(() => import('@/pages/Dashboard'))
const DiscoverProjects = lazy(() => import('@/pages/DiscoverProjects'))
const ProjectDetails = lazy(() => import('@/pages/ProjectDetails'))
const CreateProject = lazy(() => import('@/pages/CreateProject'))
const MyContributions = lazy(() => import('@/pages/MyContributions'))
const RefundCenter = lazy(() => import('@/pages/RefundCenter'))
const VerificationCenter = lazy(() => import('@/pages/VerificationCenter'))
const TransactionHistory = lazy(() => import('@/pages/TransactionHistory'))
const Settings = lazy(() => import('@/pages/Settings'))
const NotFound = lazy(() => import('@/pages/NotFound'))

function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return null
}

function PageFallback() {
  return (
    <PageContainer>
      <div role="status" aria-label="Loading workspace">
        <div className="h-4 w-32 animate-pulse rounded-full bg-surface-muted" />
        <div className="mt-3 h-9 w-64 max-w-full animate-pulse rounded-xl bg-surface-muted" />
        <div className="mt-2 h-4 w-96 max-w-full animate-pulse rounded-full bg-surface-muted" />
        <div className="mt-6 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              className="h-52 animate-pulse rounded-3xl border border-line bg-surface-raised"
              aria-hidden="true"
            />
          ))}
        </div>
        <span className="sr-only">Loading workspace</span>
      </div>
    </PageContainer>
  )
}

function withSuspense(element) {
  return <Suspense fallback={<PageFallback />}>{element}</Suspense>
}

export function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <NotificationProvider>
          <WalletProvider>
            <NetworkProvider>
              <BrowserRouter basename={import.meta.env.BASE_URL}>
                <ScrollToTop />
                <Routes>
                  <Route element={<AppLayout />}>
                    <Route index element={withSuspense(<Dashboard />)} />
                    <Route
                      path="projects"
                      element={withSuspense(<DiscoverProjects />)}
                    />
                    <Route
                      path="projects/:projectId"
                      element={withSuspense(<ProjectDetails />)}
                    />

                    <Route element={<RequireWallet />}>
                      <Route
                        path="create-project"
                        element={withSuspense(<CreateProject />)}
                      />
                      <Route
                        path="contributions"
                        element={withSuspense(<MyContributions />)}
                      />
                      <Route
                        path="refunds"
                        element={withSuspense(<RefundCenter />)}
                      />
                      <Route
                        path="verification"
                        element={withSuspense(<VerificationCenter />)}
                      />
                      <Route
                        path="transactions"
                        element={withSuspense(<TransactionHistory />)}
                      />
                    </Route>

                    <Route
                      path="settings"
                      element={withSuspense(<Settings />)}
                    />
                    <Route path="*" element={withSuspense(<NotFound />)} />
                  </Route>
                </Routes>
              </BrowserRouter>
            </NetworkProvider>
          </WalletProvider>
        </NotificationProvider>
      </MotionConfig>
    </ErrorBoundary>
  )
}

export default App
