import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen ambient-mesh flex items-center justify-center p-6 text-[color:var(--text-primary)]">
          <div className="glass-panel rounded-2xl p-8 max-w-md w-full text-center space-y-4">
            <h1 className="font-display text-xl font-semibold text-[color:var(--text-primary)]">
              Something interrupted your session
            </h1>
            <p className="text-sm text-[color:var(--text-muted)]">
              Please reload the page to restore your Somnara workspace.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="neon-cta px-5 py-2.5 rounded-xl text-sm font-semibold"
            >
              Reload Somnara
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
