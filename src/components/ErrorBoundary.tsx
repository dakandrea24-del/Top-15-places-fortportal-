import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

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
    let displayMsg = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; path?: string };
      if (parsed.error) {
        displayMsg = `Database access notice (${parsed.path || 'Firestore'}): ${parsed.error}`;
      }
    } catch {
      // Plain error message
    }
    return { hasError: true, message: displayMsg };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F8F7F3] p-6 text-[#112219]">
          <div className="max-w-md rounded-2xl border border-emerald-950/15 bg-white p-6 text-center shadow-lg">
            <AlertTriangle className="mx-auto h-10 w-10 text-[#C8922B]" />
            <h1 className="font-display mt-3 text-xl font-semibold">Something needs a refresh</h1>
            <p className="mt-2 text-xs leading-relaxed text-emerald-950/75">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#123524] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1a4932] cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Reload Guide</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
