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
      message: error.message || 'একটি অপ্রত্যাশিত ত্রুটি ঘটেছে।',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAFBF9] text-[#162017] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#D9E2D7] p-8">
            <p className="text-xs tracking-wide text-[#C4121A] font-medium mb-2">
              জরুরি বিজ্ঞপ্তি
            </p>
            <h1 className="font-display text-2xl font-semibold text-[#143D1B] mb-3">
              পাঠ চলার সময় একটি সমস্যা দেখা দিয়েছে
            </h1>
            <p className="text-sm text-[#4A594B] leading-relaxed mb-6">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#143D1B] text-[#FAFBF9] text-sm font-medium hover:bg-[#C4121A] transition-colors cursor-pointer"
            >
              পাতা রিলোড করুন
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
