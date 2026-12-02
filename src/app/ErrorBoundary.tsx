import { Component, type ErrorInfo, type ReactNode } from 'react';
import { toErrorReport, type ErrorReport } from '@/shared/errors';

export interface ErrorBoundaryProps {
  children: ReactNode;
  /** Rendered instead of the children after a render error. */
  renderFallback(report: ErrorReport): ReactNode;
  /** Called once per caught error, with the component stack in `details`. */
  onError?(report: ErrorReport): void;
}

interface ErrorBoundaryState {
  readonly report: ErrorReport | null;
}

/**
 * React error boundary around the whole screen tree. A render error is fatal:
 * the children (including the GameContainer) unmount, which destroys the Phaser
 * instance, and the fallback (error screen) is shown. React logs the error itself.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { report: null };

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return { report: toErrorReport(error, 'react', true) };
  }

  override componentDidCatch(error: unknown, info: ErrorInfo): void {
    const report = toErrorReport(error, 'react', true);
    const componentStack = info.componentStack?.trim();
    this.props.onError?.(
      componentStack === undefined || componentStack === ''
        ? report
        : { ...report, details: componentStack.split('\n').map((line) => line.trim()) },
    );
  }

  override render(): ReactNode {
    const { report } = this.state;
    return report === null ? this.props.children : this.props.renderFallback(report);
  }
}
