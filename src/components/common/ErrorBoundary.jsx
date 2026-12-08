import { Component } from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'
import { Button } from '@/components/common/Button'

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, message: '' }
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering error occurred.',
    }
  }

  componentDidCatch(error, info) {
    console.error('CivicProof rendering error:', error, info)
  }

  handleReload = () => {
    window.location.reload()
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="grid min-h-screen place-items-center bg-canvas p-6">
          <div className="w-full max-w-lg rounded-3xl border border-line bg-surface p-8 text-center shadow-lift">
            <div className="mx-auto mb-5 grid size-14 place-items-center rounded-2xl bg-danger-50 text-danger-500">
              <AlertTriangle className="size-6" aria-hidden="true" />
            </div>
            <h1 className="font-display text-2xl font-semibold text-ink">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              CivicProof hit an unexpected interface error. No wallet action or
              transaction was submitted from this screen.
            </p>
            <pre className="mt-4 overflow-x-auto rounded-xl bg-surface-muted p-3 text-left text-xs text-muted">
              {this.state.message}
            </pre>
            <Button
              className="mt-6"
              onClick={this.handleReload}
              variant="primary"
            >
              <RefreshCw className="size-4" aria-hidden="true" />
              Reload CivicProof
            </Button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}

export default ErrorBoundary
