import React from 'react';
import {AlertTriangle, RefreshCw} from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  {children: React.ReactNode},
  ErrorBoundaryState
> {
  constructor(props: {children: React.ReactNode}) {
    super(props);
    this.state = {hasError: false, message: ''};
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'অ্যাপ চালু করতে একটি অপ্রত্যাশিত সমস্যা হয়েছে।',
    };
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0B0F17] text-slate-100 flex items-center justify-center p-4">
          <div className="max-w-md w-full rounded-2xl bg-[#111827] border border-slate-800 p-6 text-center space-y-4 shadow-2xl">
            <div className="mx-auto h-12 w-12 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-rose-400" />
            </div>
            <h1 className="text-lg font-extrabold text-white">
              সিস্টেমে সাময়িক সমস্যা হয়েছে
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              দয়া করে পেজটি রিলোড করে আবার চেষ্টা করুন। যদি পারমিশন এরর দেখায় তবে সঠিক Google অ্যাকাউন্ট দিয়ে লগইন করুন।
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="press-feedback h-10 px-5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>রিলোড করুন</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
