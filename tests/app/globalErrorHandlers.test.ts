import { describe, expect, it, vi } from 'vitest';
import { createErrorReportChannel, installGlobalErrorHandlers } from '@/app/globalErrorHandlers';
import type { ErrorReport } from '@/shared/errors';

const first: ErrorReport = { source: 'window', message: 'first', isFatal: true };
const second: ErrorReport = { source: 'window', message: 'second', isFatal: true };

function createRejectionEvent(reason: unknown): Event {
  // jsdom has no PromiseRejectionEvent; the handler only reads `reason`.
  return Object.assign(new Event('unhandledrejection'), { reason });
}

describe('createErrorReportChannel', () => {
  it('buffers the first report until a listener subscribes', () => {
    const channel = createErrorReportChannel();
    const listener = vi.fn();

    channel.report(first);
    channel.report(second);
    channel.subscribe(listener);

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith(first);
  });

  it('forwards reports directly to a subscribed listener and stops after unsubscribe', () => {
    const channel = createErrorReportChannel();
    const listener = vi.fn();
    const unsubscribe = channel.subscribe(listener);

    channel.report(first);
    unsubscribe();
    channel.report(second);

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith(first);
  });

  it('does not let a stale unsubscribe remove a newer listener', () => {
    const channel = createErrorReportChannel();
    const unsubscribeOld = channel.subscribe(vi.fn());
    const current = vi.fn();
    channel.subscribe(current);

    unsubscribeOld();
    channel.report(first);

    expect(current).toHaveBeenCalledWith(first);
  });
});

describe('installGlobalErrorHandlers', () => {
  it('reports uncaught errors and unhandled rejections as fatal and logs them', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const target = new EventTarget();
    const onFatalError = vi.fn();
    installGlobalErrorHandlers(onFatalError, target);
    const thrown = new Error('uncaught');

    target.dispatchEvent(new ErrorEvent('error', { error: thrown, message: 'uncaught' }));
    target.dispatchEvent(createRejectionEvent('rejected'));

    expect(onFatalError).toHaveBeenNthCalledWith(1, expect.objectContaining({ source: 'window', message: 'uncaught', isFatal: true }));
    expect(onFatalError).toHaveBeenNthCalledWith(2, { source: 'promise', message: 'rejected', isFatal: true });
    expect(consoleError).toHaveBeenCalledTimes(2);
  });

  it('falls back to the event message when the error object is missing', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const target = new EventTarget();
    const onFatalError = vi.fn();
    installGlobalErrorHandlers(onFatalError, target);

    target.dispatchEvent(new ErrorEvent('error', { message: 'Script error.' }));

    expect(onFatalError).toHaveBeenCalledWith({ source: 'window', message: 'Script error.', isFatal: true });
  });

  it('removes both handlers on uninstall', () => {
    const target = new EventTarget();
    const onFatalError = vi.fn();
    const uninstall = installGlobalErrorHandlers(onFatalError, target);

    uninstall();
    target.dispatchEvent(new ErrorEvent('error', { message: 'late' }));
    target.dispatchEvent(createRejectionEvent('late'));

    expect(onFatalError).not.toHaveBeenCalled();
  });
});
