import React from 'react';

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

  componentDidCatch(error: Error) {
    console.error('Application Error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="flex min-h-screen items-center justify-center p-6 text-center"
          style={{
            backgroundColor: '#254F8C',
            color: '#F7F5EF',
          }}
        >
          <div
            className="max-w-md rounded-2xl border p-8 shadow-xl"
            style={{
              backgroundColor: 'rgba(247, 245, 239, 0.96)',
              color: '#142B4D',
              borderColor: 'rgba(20, 43, 77, 0.15)',
            }}
          >
            <h1 className="font-display text-2xl font-bold">
              حدث خطأ غير متوقع
            </h1>
            <p className="mt-3 text-sm" style={{ color: '#324C70' }}>
              يرجى إعادة تحميل الصفحة للمتابعة.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 min-h-[44px] rounded-lg px-6 py-2.5 text-sm font-semibold cursor-pointer"
              style={{
                backgroundColor: '#F2B204',
                color: '#142B4D',
              }}
            >
              إعادة تحميل الدعوة
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
