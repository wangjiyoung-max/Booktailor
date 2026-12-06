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
        <div className="min-h-screen bg-[#f3ecdd] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#fcf9f2] border border-[#c4b393] rounded-2xl p-8 text-center">
            <p className="font-serif-kr text-lg font-bold text-[#23324f] mb-2">
              잠시 연결을 확인하고 있습니다
            </p>
            <p className="text-sm text-[#4a5a78] leading-relaxed mb-6">
              데이터를 불러오는 중 문제가 발생했습니다. 페이지를 새로고침하면 정상적으로 복구됩니다.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-lg bg-[#d66f45] hover:bg-[#b84f27] text-[#fcf9f2] text-sm font-semibold cursor-pointer"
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
