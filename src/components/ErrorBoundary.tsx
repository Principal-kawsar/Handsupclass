import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { HandsupLogo } from './HandsupLogo';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    let message = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(message) as { error?: string; operationType?: string; path?: string };
      if (parsed && typeof parsed.error === 'string' && parsed.operationType) {
        message = `Cloud sync error (${parsed.operationType} on ${parsed.path ?? 'database'}): ${parsed.error}`;
      }
    } catch {
      // Plain error message
    }
    return { hasError: true, message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Handsupclass ErrorBoundary:', error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen flex items-center justify-center p-6 relative">
        <div className="aurora-canvas" aria-hidden="true">
          <div className="aurora-orb aurora-orb-1" />
          <div className="aurora-orb aurora-orb-2" />
          <div className="aurora-orb aurora-orb-3" />
          <div className="aurora-orb aurora-orb-4" />
        </div>
        <div className="glass-surface-strong max-w-md w-full rounded-3xl p-6 sm:p-7 animate-view-in">
          <div className="flex items-center gap-2.5 mb-5">
            <span className="icon-orb-3d w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 via-sky-500 to-fuchsia-500 flex items-center justify-center text-white shrink-0">
              <HandsupLogo className="w-5 h-5" />
            </span>
            <span className="font-display text-lg font-extrabold tracking-tight bg-gradient-to-r from-indigo-700 via-sky-600 to-fuchsia-600 dark:from-indigo-300 dark:via-sky-300 dark:to-fuchsia-300 bg-clip-text text-transparent">
              Handsupclass
            </span>
          </div>
          <div className="flex items-start gap-3 mb-5">
            <div className="w-9 h-9 rounded-xl bg-rose-500/15 border border-rose-400/30 flex items-center justify-center text-rose-600 dark:text-rose-400 shrink-0 mt-0.5">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                Something went wrong
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 break-words leading-relaxed">
                {this.state.message}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="btn-3d btn-3d-primary w-full min-h-[44px] inline-flex items-center justify-center gap-2 text-sm font-bold rounded-xl cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Reload Handsupclass
          </button>
        </div>
      </div>
    );
  }
}
