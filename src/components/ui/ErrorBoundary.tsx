import React from 'react';
import { RefreshCw } from 'lucide-react';
import { NextAppIcon } from './BrandLogo';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('[NEXT] Unhandled UI error:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100dvh] ambient-canvas flex items-center justify-center p-6">
          <div className="glass-panel rounded-[32px] max-w-md w-full p-8 text-center space-y-5">
            <div className="flex justify-center">
              <NextAppIcon size="xl" alt="NEXT" />
            </div>
            <div className="space-y-2">
              <h1 className="font-display text-xl font-bold text-[#10121B] dark:text-white">
                Something unexpected happened
              </h1>
              <p className="text-sm text-[#55586B] dark:text-[#989DB6] leading-relaxed">
                Your plans and tasks remain safely stored on this device. Reload NEXT to continue where you left off.
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full btn-monochrome text-sm font-semibold"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Reload NEXT</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
