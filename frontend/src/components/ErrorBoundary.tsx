import React from "react";
import { AlertTriangle, RefreshCw, RotateCcw } from "lucide-react";

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error("[Wish Master ErrorBoundary]", error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-950 bg-celebration-gradient px-4 text-slate-100">
          <div className="glass-panel max-w-md w-full rounded-3xl p-8 text-center space-y-5">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/20 border border-rose-400/30">
              <AlertTriangle className="h-7 w-7 text-rose-400" />
            </div>

            <div>
              <h1 className="font-display text-2xl font-bold text-white">
                Something went wrong
              </h1>
              <p className="mt-2 text-sm text-slate-300">
                Wish Master hit an unexpected UI error, but your saved wishes are safe.
              </p>
              {import.meta.env.DEV && this.state.error?.message && (
                <pre className="mt-3 max-h-32 overflow-auto rounded-xl border border-rose-500/30 bg-black/40 p-3 text-left text-xs text-rose-200 whitespace-pre-wrap">
                  {this.state.error.message}
                </pre>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={this.handleReset}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-pink-500 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:brightness-110 transition"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Try Again</span>
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/5 px-5 py-2.5 text-sm font-semibold text-slate-200 hover:bg-white/15 transition"
              >
                <RefreshCw className="h-4 w-4" />
                <span>Reload Page</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
