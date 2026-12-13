import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Terjadi kendala saat memuat undangan.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Wedding App ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF9F7] text-[#141413] flex items-center justify-center px-6">
          <div className="max-w-md w-full border border-[#E4E2DD] bg-white p-8 text-center">
            <p className="text-xs tracking-[0.2em] text-[#6B6A66] mb-3">CICI &amp; NAZI</p>
            <h1 className="font-editorial text-3xl text-[#141413] mb-3 text-balance">
              Maaf, terjadi kendala sementara
            </h1>
            <p className="text-sm text-[#575652] leading-relaxed mb-6">
              Halaman undangan mengalami gangguan teknis. Silakan muat ulang untuk melanjutkan.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 bg-[#2D4739] text-white text-sm font-medium hover:bg-[#1F352B] transition-colors whitespace-nowrap"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
