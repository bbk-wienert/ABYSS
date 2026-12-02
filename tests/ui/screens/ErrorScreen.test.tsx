import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { ErrorReport } from '@/shared/errors';
import { ErrorScreen } from '@/ui/screens/ErrorScreen';
import { uiText } from '@/ui/text/uiText';

const text = uiText.error;

const contentReport: ErrorReport = {
  source: 'content',
  message: 'Validation failed: 2 errors',
  isFatal: true,
  stack: 'Error: Validation failed\n    at bootstrap',
  details: ['class.warrior: unknown start weapon', 'region.lost_forest: missing boss'],
};

describe('ErrorScreen', () => {
  it('shows a clear message for the error source and focuses "Neu laden"', () => {
    render(<ErrorScreen report={contentReport} showDetails={false} onReload={vi.fn()} />);

    expect(screen.getByRole('heading', { level: 1, name: text.title })).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toBe(text.messageContent);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: text.reload }));
  });

  it('calls onReload when the reload button is pressed', () => {
    const onReload = vi.fn();
    render(<ErrorScreen report={contentReport} showDetails={false} onReload={onReload} />);
    fireEvent.click(screen.getByRole('button', { name: text.reload }));
    expect(onReload).toHaveBeenCalledTimes(1);
  });

  it('hides technical details unless requested', () => {
    render(<ErrorScreen report={contentReport} showDetails={false} onReload={vi.fn()} />);
    expect(screen.queryByText(text.detailsSummary)).toBeNull();
    expect(screen.queryByText(/Validation failed/)).toBeNull();
  });

  it('shows message, detail lines and stack in development', () => {
    render(<ErrorScreen report={contentReport} showDetails onReload={vi.fn()} />);
    expect(screen.getByText(text.detailsSummary)).toBeTruthy();
    expect(screen.getByText('Meldung: Validation failed: 2 errors')).toBeTruthy();
    expect(screen.getByText('class.warrior: unknown start weapon')).toBeTruthy();
    expect(screen.getByText(/at bootstrap/)).toBeTruthy();
  });

  it('falls back to a generic message for unexpected errors', () => {
    render(
      <ErrorScreen
        report={{ source: 'window', message: 'boom', isFatal: true }}
        showDetails={false}
        onReload={vi.fn()}
      />,
    );
    expect(screen.getByRole('alert').textContent).toBe(text.messageGeneric);
  });
});
