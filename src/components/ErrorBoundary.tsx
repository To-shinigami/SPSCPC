import React from 'react';
import { RefreshCw } from 'lucide-react';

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
    let friendly = 'Something interrupted the gallery view. Please reload to continue.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string };
      if (parsed?.error) {
        if (parsed.error.includes('Quota exceeded')) {
          friendly = 'Daily database quota has been reached and will reset tomorrow.';
        } else if (parsed.error.includes('permission') || parsed.error.includes('PERMISSION_DENIED')) {
          friendly = 'You do not have permission to perform that action. Try signing in with your verified Google account.';
        }
      }
    } catch {
      if (error.message && error.message.length < 180) {
        friendly = error.message;
      }
    }
    return { hasError: true, message: friendly };
  }

  handleReload = (): void => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen glass-canvas-bg flex items-center justify-center px-6 text-[var(--ink)]">
          <div className="liquid-glass-strong max-w-md w-full rounded-3xl p-8 text-center">
            <span className="logo-glass-plate inline-flex items-center justify-center rounded-2xl mx-auto mb-6">
              <img
                src="/assets/spsc_logo.png"
                alt="SPSC Photography Club"
                className="h-9 w-auto object-contain"
              />
            </span>
            <h1 className="font-display text-3xl font-semibold text-[var(--ink)] mb-2">
              Unable to load view
            </h1>
            <p className="text-sm text-[var(--body)] leading-relaxed mb-6">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="liquid-btn-primary inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full text-[13px] font-medium cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Reload Gallery
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
