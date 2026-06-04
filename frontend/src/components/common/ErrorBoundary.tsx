import { Component, ReactNode } from "react";
import { AlertTriangle } from "lucide-react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: { componentStack: string }) {
    // eslint-disable-next-line no-console
    console.error("ErrorBoundary caught:", error, info);
  }

  reset = () => this.setState({ hasError: false, error: undefined });

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-ink-950 p-4">
          <div className="w-full max-w-md rounded-3xl border border-red-500/30 bg-ink-900/70 p-8 text-center shadow-lift">
            <span className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-full border border-red-500/30 bg-red-500/10">
              <AlertTriangle className="h-7 w-7 text-red-400" />
            </span>
            <h2 className="mb-2 font-display text-2xl font-semibold tracking-tightest text-cream">
              Đã xảy ra lỗi
            </h2>
            <p className="mb-7 text-sm text-sand">
              Vui lòng tải lại trang. Nếu lỗi tiếp diễn, liên hệ hỗ trợ.
            </p>
            <button
              onClick={() => {
                this.reset();
                window.location.reload();
              }}
              className="btn-gold"
            >
              Tải lại
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
