import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ErrorBoundary } from '@/app/ErrorBoundary';
import type { ErrorReport } from '@/shared/errors';

function Thrower({ message }: { message: string }): never {
  throw new Error(message);
}

function renderFallback(report: ErrorReport) {
  return <p role="alert">{`${report.source}: ${report.message}`}</p>;
}

function silenceReactErrorLog(): void {
  // React logs caught render errors itself; keep the test output readable.
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
}

describe('ErrorBoundary', () => {
  it('renders the children when nothing throws', () => {
    render(
      <ErrorBoundary renderFallback={renderFallback}>
        <p>content</p>
      </ErrorBoundary>,
    );

    expect(screen.getByText('content')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('replaces the children with the fallback after a render error', () => {
    silenceReactErrorLog();

    render(
      <ErrorBoundary renderFallback={renderFallback}>
        <p>content</p>
        <Thrower message="render failed" />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('alert').textContent).toBe('react: render failed');
    expect(screen.queryByText('content')).toBeNull();
  });

  it('reports the error once as fatal with the component stack', () => {
    silenceReactErrorLog();
    const onError = vi.fn();

    render(
      <ErrorBoundary renderFallback={renderFallback} onError={onError}>
        <Thrower message="render failed" />
      </ErrorBoundary>,
    );

    expect(onError).toHaveBeenCalledTimes(1);
    const report = onError.mock.calls[0]?.[0] as ErrorReport;
    expect(report).toMatchObject({ source: 'react', message: 'render failed', isFatal: true });
    expect(report.details?.some((line) => line.includes('Thrower'))).toBe(true);
  });
});
