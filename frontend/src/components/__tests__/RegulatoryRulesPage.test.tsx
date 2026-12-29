import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, it, expect, vi } from 'vitest';
import { RegulatoryRulesPage } from '../../pages/workspace/RegulatoryRulesPage';

vi.mock('../../api/hooks', () => ({
  useRules: () => ({ data: undefined, isLoading: false }),
}));

function renderRulesPage() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <RegulatoryRulesPage />
    </QueryClientProvider>
  );
}

describe('RegulatoryRulesPage', () => {
  it('renders the Before You Apply title and subtitle without technical jargon', () => {
    renderRulesPage();

    expect(screen.getByText('Before You Apply')).toBeInTheDocument();
    expect(
      screen.getByText('Check the important requirements for your institution.')
    ).toBeInTheDocument();
  }, 15000);

  it('filters requirements by search query and category', () => {
    renderRulesPage();

    const searchInput = screen.getByLabelText(/Search requirements/i);
    fireEvent.change(searchInput, { target: { value: 'Fire' } });

    expect(screen.getAllByText(/Valid Fire Safety NOC/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText(/Campus Land Size/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Clear search/i }));
    expect(screen.getAllByText(/Campus Land Size/i).length).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getByRole('button', { name: /^Safety$/i }));
    expect(screen.getAllByText(/Valid Fire Safety NOC/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText(/Security Deposit/i)).not.toBeInTheDocument();
  });

  it('updates the detail panel when selecting a requirement', () => {
    renderRulesPage();

    fireEvent.click(screen.getByText(/Enough Teachers \(1 per 15 Students\)/i));

    expect(screen.getByText(/What to make sure of/i)).toBeInTheDocument();
    expect(screen.getByText(/Documents to upload/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Teacher count matches your total student seats/i)
    ).toBeInTheDocument();
  });
});
