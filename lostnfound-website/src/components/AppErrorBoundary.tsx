import { Component, type ReactNode } from 'react'

export default class AppErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (this.state.failed) {
      return (
        <main className="grid min-h-screen place-items-center p-6">
          <div className="surface max-w-lg p-8 text-center" role="alert">
            <p className="eyebrow mb-3">Let's get you back on track</p>
            <h1 className="text-3xl text-primary">Unable to load this page</h1>
            <p className="mt-4 text-sm leading-7 text-muted-foreground">
              This page couldn't be opened. Check your connection and reload to
              get the latest version of Lost&Found.
            </p>
            <button
              className="button-primary mt-6"
              onClick={() => window.location.reload()}
            >
              Reload the page
            </button>
          </div>
        </main>
      )
    }
    return this.props.children
  }
}
