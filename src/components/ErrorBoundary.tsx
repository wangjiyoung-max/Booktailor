import {Component, type ErrorInfo, type ReactNode} from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {hasError: false, message: ''};
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || '예기치 않은 오류가 발생했습니다.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Booktailor ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#fcfbfa] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#e7e1d8] rounded-2xl p-8 text-center">
            <p className="font-serif-kr text-lg font-bold text-[#1e1b19] mb-2">
              잠시 연결을 확인하고 있습니다
            </p>
            <p className="text-sm text-[#5c5651] leading-relaxed mb-6">
              데이터를 불러오는 중 문제가 발생했습니다. 페이지를 새로고침하면 정상적으로 복구됩니다.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-lg bg-[#b54949] hover:bg-[#993939] text-white text-sm font-semibold cursor-pointer"
            >
              새로고침
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
